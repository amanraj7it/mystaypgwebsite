import { useCallback, useEffect, useState } from 'react'
import { FileSpreadsheet, FileText } from 'lucide-react'
import { apiRequest, downloadProtectedFile, formatINR } from '../../api/client'
import { usePropertyScope } from '../../context/PropertyScopeContext'
import { useToast } from '../../context/ToastContext'
import DataTable from '../../components/DataTable'
import LoadingState from '../../components/LoadingState'

export default function ManagerReportsPage() {
  const { properties, selectedPropertyId } = usePropertyScope()
  const { showToast } = useToast()
  const [pnl, setPnl] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''
      const res = await apiRequest(`/reports/pnl${qs}`)
      setPnl(res.data)
    } catch (err) {
      showToast(err.message, 'error')
    } finally {
      setLoading(false)
    }
  }, [selectedPropertyId, showToast])

  useEffect(() => {
    load()
  }, [load])

  const qs = selectedPropertyId ? `?property_id=${selectedPropertyId}` : ''

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-brand-950">Building Reports</h2>
          <p className="text-sm text-brand-700">Occupancy and rent collection reports for your assigned buildings only.</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() =>
              downloadProtectedFile(`/reports/export/pdf${qs}`, 'stayease_building_report.pdf').catch((e) =>
                showToast(e.message, 'error'),
              )
            }
            className="btn-primary flex items-center gap-2 text-sm"
          >
            <FileText className="w-4 h-4" /> Export PDF
          </button>
          <button
            onClick={() =>
              downloadProtectedFile(`/reports/export/excel${qs}`, 'stayease_building_report.xlsx').catch((e) =>
                showToast(e.message, 'error'),
              )
            }
            className="btn-secondary flex items-center gap-2 text-sm"
          >
            <FileSpreadsheet className="w-4 h-4" /> Export Excel
          </button>
        </div>
      </div>

      <DataTable
        columns={[
          { key: 'name', header: 'Assigned Building' },
          { key: 'total_rooms', header: 'Rooms' },
          { key: 'occupied_beds', header: 'Occupied Beds' },
          { key: 'vacant_beds', header: 'Vacant Beds' },
          { key: 'occupancy_rate', header: 'Occupancy %', render: (r) => <span className="font-semibold">{r.occupancy_rate}%</span> },
        ]}
        rows={selectedPropertyId ? properties.filter((p) => p.id === selectedPropertyId) : properties}
      />

      {loading || !pnl ? (
        <LoadingState />
      ) : (
        <DataTable
          columns={[
            { key: 'property_name', header: 'Building' },
            { key: 'revenue', header: 'Collected Revenue', render: (r) => formatINR(r.revenue) },
            { key: 'expenses', header: 'Expenses', render: (r) => formatINR(r.expenses) },
            { key: 'profit', header: 'Net', render: (r) => <span className="font-semibold">{formatINR(r.profit)}</span> },
          ]}
          rows={pnl.by_property}
        />
      )}
    </div>
  )
}
