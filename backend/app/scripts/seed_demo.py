import asyncio
import sys
from datetime import date, datetime, timedelta, timezone
from motor.motor_asyncio import AsyncIOMotorClient

from app.core.config import get_settings
from app.core.database import ensure_indexes
from app.core.dependencies import DEFAULT_MANAGER_PERMISSIONS
from app.core.security import hash_password


async def seed_demo(reset: bool = False) -> None:
    """Seed MyStayPG demo data (Sea Breeze at OMR & Ezy Connect in Semmancheri, Chennai)."""
    settings = get_settings()
    client = AsyncIOMotorClient(settings.mongodb_uri, serverSelectionTimeoutMS=5000)
    db = client[settings.mongodb_db_name]
    try:
        await client.admin.command("ping")
        await ensure_indexes(db)

        if reset:
            for col in (
                "properties",
                "rooms",
                "tenancies",
                "rent_invoices",
                "payments",
                "expenses",
                "complaints",
                "food_menus",
                "notices",
                "leave_requests",
                "visitors",
                "maintenance_tasks",
                "counters",
            ):
                await db[col].delete_many({})
            await db.users.delete_many({"role": {"$in": ["manager", "student"]}})

        now = datetime.now(timezone.utc)
        today = date.today()

        # 1. Owner
        owner = await db.users.find_one({"email": settings.owner_email.lower()})
        if not owner:
            res = await db.users.insert_one(
                {
                    "name": settings.owner_name,
                    "email": settings.owner_email.lower(),
                    "phone": "+919841647318",
                    "password_hash": hash_password(settings.owner_password),
                    "role": "owner",
                    "assigned_property_ids": [],
                    "permissions": {},
                    "is_active": True,
                    "created_at": now,
                }
            )
            owner_id = res.inserted_id
        else:
            owner_id = owner["_id"]

        existing_props = await db.properties.count_documents({"owner_id": owner_id})
        if existing_props >= 2 and not reset:
            print("[seed_demo] Demo data already populated. Pass --reset to refresh with MyStayPG data.")
            return

        # 2. Properties (Real MyStayPG Chennai OMR Buildings)
        p1_res = await db.properties.insert_one(
            {
                "owner_id": owner_id,
                "name": "MyStayPG — Sea Breeze at OMR",
                "address": "Manavalan Garden, Plot No. 3, Majestic Layout, Semmancheri",
                "city": "Chennai, Tamil Nadu",
                "total_floors": 4,
                "contact_number": "+91 98416 47318",
                "is_active": True,
                "created_at": now,
            }
        )
        p2_res = await db.properties.insert_one(
            {
                "owner_id": owner_id,
                "name": "MyStayPG — Ezy Connect",
                "address": "1/198A, Aalamaram Bus Stop, OMR, Rajiv Gandhi Salai (Opp. TATA Showroom), Semmancheri",
                "city": "Chennai, Tamil Nadu",
                "total_floors": 4,
                "contact_number": "+91 73972 23436",
                "is_active": True,
                "created_at": now,
            }
        )
        p1_id, p2_id = p1_res.inserted_id, p2_res.inserted_id

        # 3. Managers (2 wardens, each assigned to 1 MyStayPG building)
        mgr_pw = hash_password("Manager@123")
        m1_res = await db.users.insert_one(
            {
                "name": "Karthikeyan S",
                "email": "manager1@stayease.com",
                "phone": "+91 98416 47318",
                "password_hash": mgr_pw,
                "role": "manager",
                "assigned_property_ids": [p1_id],
                "permissions": dict(DEFAULT_MANAGER_PERMISSIONS),
                "is_active": True,
                "created_at": now,
            }
        )
        m2_res = await db.users.insert_one(
            {
                "name": "Vignesh Kumar",
                "email": "manager2@stayease.com",
                "phone": "+91 73972 23436",
                "password_hash": mgr_pw,
                "role": "manager",
                "assigned_property_ids": [p2_id],
                "permissions": dict(DEFAULT_MANAGER_PERMISSIONS),
                "is_active": True,
                "created_at": now,
            }
        )

        # 4. Rooms (1, 2, 3, and 4 sharing options — starting ₹7,500)
        room_specs = [
            (p1_id, "101", 1, "quad", 7500.0),
            (p1_id, "102", 1, "triple", 8500.0),
            (p1_id, "201", 2, "double", 10000.0),
            (p1_id, "301", 3, "single", 14000.0),
            (p2_id, "101", 1, "quad", 7800.0),
            (p2_id, "102", 1, "triple", 8800.0),
            (p2_id, "201", 2, "double", 10500.0),
            (p2_id, "301", 3, "single", 14500.0),
        ]
        bed_counts = {"single": 1, "double": 2, "triple": 3, "quad": 4}
        rooms_docs = []
        for pid, rnum, flr, rtype, rent in room_specs:
            beds = [
                {"bed_number": f"B{i}", "status": "vacant", "student_id": None}
                for i in range(1, bed_counts[rtype] + 1)
            ]
            r_res = await db.rooms.insert_one(
                {
                    "property_id": pid,
                    "room_number": rnum,
                    "floor": flr,
                    "type": rtype,
                    "beds": beds,
                    "rent_amount": rent,
                    "is_active": True,
                }
            )
            rooms_docs.append(
                {
                    "_id": r_res.inserted_id,
                    "property_id": pid,
                    "room_number": rnum,
                    "beds": beds,
                    "rent_amount": rent,
                }
            )

        # 5. Students (10 residents: 5 in Sea Breeze, 5 in Ezy Connect)
        student_names = [
            "Arjun Subramanian",
            "Praveen Raj",
            "Harish Natarajan",
            "Deepak Krishnan",
            "Sanjay Balasubramanian",
            "Naveen Kumar",
            "Rahul Venkatesh",
            "Surya Prakash",
            "Ashwin Sundaram",
            "Manoj Raghavan",
        ]
        stu_pw = hash_password("Student@123")
        student_ids = []

        p1_slots = [
            (r, b["bed_number"])
            for r in rooms_docs
            if r["property_id"] == p1_id
            for b in r["beds"]
        ][:5]
        p2_slots = [
            (r, b["bed_number"])
            for r in rooms_docs
            if r["property_id"] == p2_id
            for b in r["beds"]
        ][:5]
        slots = p1_slots + p2_slots

        cur_month = today.month
        cur_year = today.year
        prev_month = 12 if cur_month == 1 else cur_month - 1
        prev_year = cur_year - 1 if cur_month == 1 else cur_year

        receipt_seq = {p1_id: 1, p2_id: 1}

        for idx, full_name in enumerate(student_names):
            room_obj, bed_num = slots[idx]
            prop_id = room_obj["property_id"]
            email = f"student{idx + 1}@stayease.com"
            s_res = await db.users.insert_one(
                {
                    "name": full_name,
                    "email": email,
                    "phone": f"+91 98400 10{idx:03d}",
                    "password_hash": stu_pw,
                    "role": "student",
                    "assigned_property_ids": [prop_id],
                    "emergency_contact": {
                        "name": f"Parent of {full_name.split()[0]}",
                        "relation": "Parent",
                        "phone": f"+91 99400 20{idx:03d}",
                    },
                    "photo_url": "",
                    "is_active": True,
                    "created_at": now,
                }
            )
            stu_id = s_res.inserted_id
            student_ids.append((stu_id, prop_id, full_name))

            for b in room_obj["beds"]:
                if b["bed_number"] == bed_num:
                    b["status"] = "occupied"
                    b["student_id"] = stu_id
            await db.rooms.update_one({"_id": room_obj["_id"]}, {"$set": {"beds": room_obj["beds"]}})

            rent = room_obj["rent_amount"]
            t_res = await db.tenancies.insert_one(
                {
                    "student_id": stu_id,
                    "property_id": prop_id,
                    "room_id": room_obj["_id"],
                    "bed_id": bed_num,
                    "check_in_date": (today - timedelta(days=90)).isoformat(),
                    "check_out_date": None,
                    "status": "active",
                    "monthly_rent": rent,
                    "security_deposit": 3000.0,
                    "created_at": now,
                }
            )
            ten_id = t_res.inserted_id

            prev_due = date(prev_year, prev_month, 5).isoformat()
            prev_inv = await db.rent_invoices.insert_one(
                {
                    "tenancy_id": ten_id,
                    "student_id": stu_id,
                    "property_id": prop_id,
                    "month": prev_month,
                    "year": prev_year,
                    "amount": rent,
                    "due_date": prev_due,
                    "status": "paid",
                    "paid_amount": rent,
                    "created_at": now - timedelta(days=30),
                }
            )
            seq = receipt_seq[prop_id]
            receipt_seq[prop_id] += 1
            code = "SEAB" if prop_id == p1_id else "EZYC"
            await db.payments.insert_one(
                {
                    "invoice_id": prev_inv.inserted_id,
                    "student_id": stu_id,
                    "property_id": prop_id,
                    "amount": rent,
                    "method": "upi_online" if idx % 2 == 0 else "cash",
                    "status": "success",
                    "transaction_ref": f"TXN-{prev_year}{prev_month:02d}-{idx + 100}",
                    "receipt_number": f"RCPT-{code}-{prev_year}{prev_month:02d}-{seq:04d}",
                    "recorded_by": stu_id if idx % 2 == 0 else (m1_res.inserted_id if prop_id == p1_id else m2_res.inserted_id),
                    "created_at": now - timedelta(days=25),
                }
            )

            cur_due = date(cur_year, cur_month, 5).isoformat()
            if idx < 4:
                inv_status = "paid"
                paid_amt = rent
            elif idx < 7:
                inv_status = "overdue" if cur_due < today.isoformat() else "pending"
                paid_amt = 0.0
            else:
                inv_status = "pending"
                paid_amt = 0.0
                cur_due = (today + timedelta(days=4)).isoformat()

            cur_inv = await db.rent_invoices.insert_one(
                {
                    "tenancy_id": ten_id,
                    "student_id": stu_id,
                    "property_id": prop_id,
                    "month": cur_month,
                    "year": cur_year,
                    "amount": rent,
                    "due_date": cur_due,
                    "status": inv_status,
                    "paid_amount": paid_amt,
                    "created_at": now,
                }
            )
            if inv_status == "paid":
                seq = receipt_seq[prop_id]
                receipt_seq[prop_id] += 1
                await db.payments.insert_one(
                    {
                        "invoice_id": cur_inv.inserted_id,
                        "student_id": stu_id,
                        "property_id": prop_id,
                        "amount": rent,
                        "method": "upi_online" if idx % 2 == 0 else "bank_transfer",
                        "status": "success",
                        "transaction_ref": f"TXN-{cur_year}{cur_month:02d}-{idx + 200}",
                        "receipt_number": f"RCPT-{code}-{cur_year}{cur_month:02d}-{seq:04d}",
                        "recorded_by": owner_id,
                        "created_at": now - timedelta(days=2),
                    }
                )

        # 6. Expenses
        expense_items = [
            (p1_id, "food", 24000.0, (today - timedelta(days=10)).isoformat(), "Veg & Non-Veg kitchen groceries"),
            (p1_id, "electricity", 9200.0, (today - timedelta(days=6)).isoformat(), "TNEB AC & common area electricity bill"),
            (p1_id, "salary", 18500.0, (today - timedelta(days=3)).isoformat(), "Warden, cook & housekeeping staff salary"),
            (p2_id, "food", 25500.0, (today - timedelta(days=9)).isoformat(), "Monthly mess supplies (OMR Ezy Connect)"),
            (p2_id, "water", 4500.0, (today - timedelta(days=5)).isoformat(), "Metro water & RO plant servicing"),
            (p2_id, "maintenance", 5200.0, (today - timedelta(days=2)).isoformat(), "Lift & DG power backup servicing"),
        ]
        for pid, cat, amt, dt_str, desc in expense_items:
            await db.expenses.insert_one(
                {
                    "property_id": pid,
                    "category": cat,
                    "amount": amt,
                    "date": dt_str,
                    "description": desc,
                    "recorded_by": owner_id,
                }
            )

        # 7. Complaints
        await db.complaints.insert_many(
            [
                {
                    "student_id": student_ids[0][0],
                    "property_id": p1_id,
                    "category": "Wi-Fi",
                    "title": "High-speed Wi-Fi router reboot needed on 2nd floor",
                    "description": "Evening speeds drop near Room 201 balcony side.",
                    "status": "in_progress",
                    "assigned_to": "Karthikeyan S",
                    "resolution_notes": "Mesh extender firmware scheduled for update.",
                    "created_at": now - timedelta(days=3),
                    "resolved_at": None,
                },
                {
                    "student_id": student_ids[1][0],
                    "property_id": p1_id,
                    "category": "Plumbing",
                    "title": "Hot water geyser switch check in Room 101",
                    "description": "Geyser indicator blinks intermittently.",
                    "status": "pending",
                    "assigned_to": None,
                    "resolution_notes": "",
                    "created_at": now - timedelta(days=1),
                    "resolved_at": None,
                },
                {
                    "student_id": student_ids[5][0],
                    "property_id": p2_id,
                    "category": "Electrical",
                    "title": "AC remote battery replacement in Room 101",
                    "description": "Split AC remote not responding.",
                    "status": "resolved",
                    "assigned_to": "Vignesh Kumar",
                    "resolution_notes": "Replaced remote and tested cooling.",
                    "created_at": now - timedelta(days=5),
                    "resolved_at": now - timedelta(days=4),
                },
            ]
        )

        # 8. Food Menus (Veg & Non-Veg Chennai OMR Menu)
        weekly_meals = [
            ("Idli, Medu Vada, Sambar & Coconut Chutney", "Steamed Rice, Sambar, Rasam, Aloo Fry, Curd", "Chapati, Chicken Curry / Paneer Masala, Rice"),
            ("Pongal, Vada & Filter Coffee", "Lemon Rice, Curd Rice, Egg / Veg Kurma, Fryums", "Phulka, Dal Tadka, Jeera Rice"),
            ("Masala Dosa & Tomato Chutney", "Veg Meals (Sambar, Karakozhambu, Poriyal, Buttermilk)", "Chapati, Pepper Chicken / Mushroom Masala"),
            ("Poori & Aloo Masala", "Rajma Chawal, Mix Veg, Papad", "Dosa / Idiyappam, Veg Stew, Kurma"),
            ("Rava Upma & Kesari", "Biryani (Chicken / Veg) with Raita & Boiled Egg", "Phulka, Palak Paneer, Dal"),
            ("Aloo Paratha & Curd", "Sambar Rice, Curd Rice, Potato Roast", "Chapati, Chole Masala, Pulao"),
            ("Bread Omelette / Veg Sandwich & Tea", "Sunday Special Non-Veg & Veg Feast", "Light Rice, Rasam, Vegetable Fry"),
        ]
        for day_offset, (bf, ln, dn) in enumerate(weekly_meals):
            d_str = (today + timedelta(days=day_offset)).isoformat()
            for pid in (p1_id, p2_id):
                await db.food_menus.insert_one(
                    {
                        "property_id": pid,
                        "date": d_str,
                        "breakfast": bf,
                        "lunch": ln,
                        "dinner": dn,
                        "is_special": day_offset == 6,
                        "notes": "Sunday Special Veg & Non-Veg Menu" if day_offset == 6 else "Veg & Non-Veg options available",
                    }
                )

        # 9. Notices
        await db.notices.insert_many(
            [
                {
                    "property_id": p1_id,
                    "title": "₹1,000 Joining & Referral Bonus Offer",
                    "body": "Refer your colleagues from Siruseri IT Park or OMR colleges to earn a ₹1,000 referral bonus upon check-in!",
                    "priority": "normal",
                    "posted_by": m1_res.inserted_id,
                    "created_at": now - timedelta(days=2),
                },
                {
                    "property_id": p1_id,
                    "title": "Monthly Rent Due Reminder (5th of Month)",
                    "body": "Residents are requested to clear rent before the 5th via the Payments tab (UPI) or with the warden.",
                    "priority": "urgent",
                    "posted_by": m1_res.inserted_id,
                    "created_at": now - timedelta(days=1),
                },
                {
                    "property_id": p2_id,
                    "title": "Lift & Power Backup Routine Check",
                    "body": "Preventive maintenance for the lift and DG power backup is scheduled this Saturday 11 AM–12 PM.",
                    "priority": "normal",
                    "posted_by": m2_res.inserted_id,
                    "created_at": now - timedelta(days=1),
                },
            ]
        )

        # 10. Leave Requests, Visitors, Maintenance Tasks
        await db.leave_requests.insert_one(
            {
                "student_id": student_ids[0][0],
                "property_id": p1_id,
                "from_date": (today + timedelta(days=5)).isoformat(),
                "to_date": (today + timedelta(days=8)).isoformat(),
                "reason": "Weekend visit to hometown (Coimbatore)",
                "status": "pending",
                "reviewed_by": None,
                "created_at": now,
            }
        )
        await db.visitors.insert_one(
            {
                "property_id": p1_id,
                "student_id": student_ids[0][0],
                "visitor_name": "Subramanian V",
                "relation": "Father",
                "phone": "+91 98410 55667",
                "in_time": now - timedelta(hours=3),
                "out_time": now - timedelta(hours=1),
                "purpose": "Family visit",
                "recorded_by": m1_res.inserted_id,
            }
        )
        await db.maintenance_tasks.insert_many(
            [
                {
                    "property_id": p1_id,
                    "title": "Washing Machine Drum Cleaning (2nd Floor)",
                    "description": "Routine descaling and spin balance check.",
                    "status": "open",
                    "priority": "high",
                    "assigned_to": "Appliance Technician",
                    "due_date": (today + timedelta(days=3)).isoformat(),
                    "created_at": now,
                },
                {
                    "property_id": p2_id,
                    "title": "CCTV Camera Lens Cleaning (Bike Parking)",
                    "description": "Clean ground-floor parking CCTV domes.",
                    "status": "in_progress",
                    "priority": "medium",
                    "assigned_to": "Security Vendor",
                    "due_date": (today + timedelta(days=4)).isoformat(),
                    "created_at": now,
                },
            ]
        )

        print("[seed_demo] MyStayPG demo dataset seeded successfully!")
    finally:
        client.close()


if __name__ == "__main__":
    reset_flag = "--reset" in sys.argv
    asyncio.run(seed_demo(reset=reset_flag))
