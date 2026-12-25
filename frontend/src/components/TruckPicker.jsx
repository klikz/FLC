import { useEffect, useMemo, useState } from 'react'
import { fetchTrucks } from '../services/api'
import { Button, Dropdown } from '../ui'
import TruckFormDialog from './TruckFormDialog'

function ratingMeta(truck) {
  const parts = [truck.driver_name || 'Haydovchi kiritilmagan']
  if (truck.driver_phone) parts.push(truck.driver_phone)
  if (truck.rated_trips > 0) parts.push(`★ ${Number(truck.avg_rating).toFixed(1)}`)
  return parts.join(' · ')
}

/**
 * Furalar ma'lumotnomasidan tanlash (qidiruvli) + shu yerning o'zida yangi fura qo'shish.
 * onChange(truckId: string, truck | null).
 */
function TruckPicker({ value, onChange, invalid, disabled }) {
  const [trucks, setTrucks] = useState([])
  const [loading, setLoading] = useState(true)
  const [createOpen, setCreateOpen] = useState(false)

  useEffect(() => {
    let active = true
    fetchTrucks()
      .then((items) => active && setTrucks(items || []))
      .catch(() => active && setTrucks([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const items = useMemo(
    () => trucks.map((truck) => ({ id: truck.id, name: truck.plate_number, meta: ratingMeta(truck) })),
    [trucks],
  )

  const handleChange = (id) => {
    onChange(id, trucks.find((truck) => String(truck.id) === String(id)) || null)
  }

  const handleCreated = (truck) => {
    setCreateOpen(false)
    if (!truck) return
    setTrucks((current) =>
      [...current.filter((item) => item.id !== truck.id), truck].sort((a, b) =>
        a.plate_number.localeCompare(b.plate_number),
      ),
    )
    onChange(String(truck.id), truck)
  }

  return (
    <div className="ui-truck-picker">
      <Dropdown
        ariaLabel="Fura"
        items={items}
        value={value}
        onChange={handleChange}
        placeholder={loading ? 'Yuklanmoqda...' : 'Furani tanlang'}
        emptyLabel="Fura topilmadi — yangisini qo'shing"
        invalid={invalid}
        disabled={disabled || loading}
        searchThreshold={1}
      />
      <Button variant="secondary" onClick={() => setCreateOpen(true)} disabled={disabled} title="Yangi fura qo'shish">
        ＋
      </Button>
      <TruckFormDialog open={createOpen} onClose={() => setCreateOpen(false)} onSaved={handleCreated} />
    </div>
  )
}

export default TruckPicker
