import uuid
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Dict, Literal, Optional
from fastapi import APIRouter, Depends, File, Form, HTTPException, Query, UploadFile, status
from fastapi.responses import FileResponse

from app.core.config import get_settings
from app.core.database import get_database
from app.core.dependencies import (
    get_current_user,
    get_scoped_property_ids,
    require_roles,
)
from app.core.responses import success_response
from app.core.serializers import serialize_doc, to_object_id
from app.services.audit_service import log_audit

router = APIRouter(prefix="/documents", tags=["Documents"])

ALLOWED_EXTENSIONS = {".pdf", ".png", ".jpg", ".jpeg", ".webp"}


@router.get("")
async def list_documents(
    student_id: Optional[str] = Query(default=None),
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    db = get_database()
    query: Dict[str, Any] = {}
    if current_user.get("role") == "student":
        query["student_id"] = current_user["_id"]
    else:
        prop_oids = await get_scoped_property_ids(current_user)
        if current_user.get("role") == "manager":
            stu_cursor = db.users.find(
                {"role": "student", "assigned_property_ids": {"$in": prop_oids}}, {"_id": 1}
            )
            allowed_stus = [s["_id"] for s in await stu_cursor.to_list(length=1000)]
            query["student_id"] = {"$in": allowed_stus}
        if student_id:
            stu_oid = to_object_id(student_id, "student_id")
            if "student_id" in query and stu_oid not in query["student_id"]["$in"]:
                raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student outside scope")
            query["student_id"] = stu_oid

    docs = await db.documents.find(query).sort("uploaded_at", -1).to_list(length=500)
    stu_ids = list({d["student_id"] for d in docs})
    students = await db.users.find({"_id": {"$in": stu_ids}}).to_list(length=500) if stu_ids else []
    stu_map = {str(s["_id"]): s["name"] for s in students}

    result = []
    for d in docs:
        item = serialize_doc(d)
        item["student_name"] = stu_map.get(item["student_id"], "")
        result.append(item)

    return success_response(data=result, message="Documents fetched")


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    doc_type: Literal["id_proof", "admission_form", "other"] = Form(...),
    file: UploadFile = File(...),
    current_user: Dict[str, Any] = Depends(require_roles("student")),
):
    settings = get_settings()
    orig_name = file.filename or "document"
    ext = Path(orig_name).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Allowed file formats: PDF, PNG, JPG, JPEG, WEBP",
        )

    content = await file.read()
    if len(content) > 5 * 1024 * 1024:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="File must be 5MB or smaller")

    upload_root = Path(settings.upload_dir) / "documents"
    upload_root.mkdir(parents=True, exist_ok=True)
    stored_name = f"{current_user['_id']}_{uuid.uuid4().hex[:10]}{ext}"
    stored_path = upload_root / stored_name
    stored_path.write_bytes(content)

    db = get_database()
    doc = {
        "student_id": current_user["_id"],
        "doc_type": doc_type,
        "original_filename": orig_name,
        "stored_filename": stored_name,
        "file_url": f"/api/v1/documents/file/{stored_name}",
        "uploaded_at": datetime.now(timezone.utc),
        "verified": False,
    }
    res = await db.documents.insert_one(doc)
    created = await db.documents.find_one({"_id": res.inserted_id})
    await log_audit(current_user["_id"], "upload", "document", res.inserted_id, {"doc_type": doc_type})
    return success_response(data=serialize_doc(created), message="Document uploaded")


@router.patch("/{doc_id}/verify")
async def verify_document(
    doc_id: str,
    verified: bool = Query(default=True),
    current_user: Dict[str, Any] = Depends(require_roles("owner", "manager")),
):
    db = get_database()
    d_oid = to_object_id(doc_id, "doc_id")
    doc = await db.documents.find_one({"_id": d_oid})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    if current_user.get("role") == "manager":
        student = await db.users.find_one({"_id": doc["student_id"]})
        prop_oids = await get_scoped_property_ids(current_user)
        stu_props = student.get("assigned_property_ids", []) if student else []
        if not any(p in prop_oids for p in stu_props):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student outside manager scope")

    await db.documents.update_one({"_id": d_oid}, {"$set": {"verified": verified}})
    updated = await db.documents.find_one({"_id": d_oid})
    await log_audit(current_user["_id"], "verify", "document", d_oid, {"verified": verified})
    return success_response(data=serialize_doc(updated), message="Document verification updated")


@router.get("/file/{stored_filename}")
async def download_document_file(
    stored_filename: str,
    current_user: Dict[str, Any] = Depends(get_current_user),
):
    settings = get_settings()
    safe_name = Path(stored_filename).name
    db = get_database()
    doc = await db.documents.find_one({"stored_filename": safe_name})
    if not doc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Document not found")

    if current_user.get("role") == "student" and doc["student_id"] != current_user["_id"]:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Cannot access another student's document")
    if current_user.get("role") == "manager":
        student = await db.users.find_one({"_id": doc["student_id"]})
        prop_oids = await get_scoped_property_ids(current_user)
        stu_props = student.get("assigned_property_ids", []) if student else []
        if not any(p in prop_oids for p in stu_props):
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Student outside manager scope")

    file_path = Path(settings.upload_dir) / "documents" / safe_name
    if not file_path.exists():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="File missing on disk")

    return FileResponse(path=str(file_path), filename=doc.get("original_filename", safe_name))
