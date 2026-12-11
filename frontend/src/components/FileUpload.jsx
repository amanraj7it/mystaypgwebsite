import { UploadCloud } from 'lucide-react'

export default function FileUpload({ file, onFileSelect, accept = '.pdf,.png,.jpg,.jpeg,.webp', label = 'Choose file (PDF or Image, max 5MB)' }) {
  return (
    <label className="block border-2 border-dashed border-brand-100 hover:border-brand-400 rounded-2xl p-6 text-center bg-brand-50/50 cursor-pointer transition-colors">
      <input
        type="file"
        accept={accept}
        className="hidden"
        onChange={(e) => onFileSelect(e.target.files?.[0] || null)}
      />
      <UploadCloud className="w-8 h-8 text-brand-700 mx-auto mb-2" />
      <p className="text-sm font-medium text-brand-950">{file ? file.name : label}</p>
      {file && (
        <p className="text-xs text-brand-700 mt-1">{(file.size / 1024).toFixed(1)} KB selected</p>
      )}
    </label>
  )
}
