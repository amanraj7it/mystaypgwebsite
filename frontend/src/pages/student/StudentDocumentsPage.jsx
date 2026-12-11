import { useCallback, useEffect, useState } from 'react'
import { Download } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatDateTime } from '../../api/client'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import FileUpload from '../../components/FileUpload'
import StatusBadge from '../../components/StatusBadge'
import LoadingState from '../../components/LoadingState'

export default function StudentDocumentsPage() {
  const { showToast } = useToast()
  const [docs, setDocs] = useState([])
  const [loading, setLoading] = useState(true)
  const [docType, setDocType] = useState('id_proof')
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await apiRequest('/documents')
      setDocs(res.data || [])
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [showToast])

  useEffect(() => {
    load()
  }, [load])

  const handleUpload = async (e) => {
    e.preventDefault()
    if (!file) return showToast('Please choose a file first', 'warning')
    setUploading(true)
    try {
      const fd = new FormData()
      fd.append('doc_type', docType)
      fd.append('file', file)
      await apiRequest('/documents/upload', { method: 'POST', body: fd })
      showToast('Document uploaded')
      setFile(null)
      load()
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setUploading(false)
    }
  }

  const columns = [
    { key: 'original_filename', header: 'File Name' },
    { key: 'doc_type', header: 'Type', render: (r) => <span className="capitalize">{r.doc_type.replace(/_/g, ' ')}</span> },
    { key: 'uploaded_at', header: 'Uploaded', render: (r) => formatDateTime(r.uploaded_at) },
    { key: 'verified', header: 'Verification', render: (r) => <StatusBadge status={r.verified ? 'verified' : 'pending'} label={r.verified ? 'Verified' : 'Pending'} /> },
    {
      key: 'download',
      header: 'File',
      render: (r) => (
        <button
          onClick={() =>
            downloadProtectedFile(`/documents/file/${r.stored_filename}`, r.original_filename).catch((e) =>
              showToast(e.message, 'error'),
            )
          }
          className="btn-secondary text-xs py-1.5 px-3 flex items-center gap-1"
        >
          <Download className="w-3.5 h-3.5" /> View
        </button>
      ),
    },
  ]

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-brand-950">My Documents</h2>
        <p className="text-sm text-brand-700">Upload ID proof or admission documents for verification.</p>
      </div>

      <form onSubmit={handleUpload} className="card p-6 space-y-4">
        <div className="space-y-1 max-w-xs">
          <label className="text-xs font-semibold text-brand-950">Document Type</label>
          <select value={docType} onChange={(e) => setDocType(e.target.value)} className="input-field">
            <option value="id_proof">ID Proof (Aadhaar / Passport)</option>
            <option value="admission_form">Admission Form</option>
            <option value="other">Other</option>
          </select>
        </div>
        <FileUpload file={file} onFileSelect={setFile} />
        <button type="submit" disabled={uploading || !file} className="btn-primary">
          {uploading ? 'Uploading...' : 'Upload Document'}
        </button>
      </form>

      {loading ? <LoadingState /> : <DataTable columns={columns} rows={docs} />}
    </div>
  )
}
