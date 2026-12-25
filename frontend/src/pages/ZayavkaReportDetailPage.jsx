import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { fetchZayavkaReportDetail } from '../services/api'
import Money2 from '../components/Money2'
import { formatDate, getCargoLocationLabel } from '../utils/formatters'
import {
  Badge,
  ButtonLink,
  Card,
  EmptyState,
  InfoGrid,
  Page,
  PageHeader,
  Plate,
  Progress,
  Skeleton,
  Stat,
  Stats,
  StatusPill,
} from '../ui'

const formatNumber = (value, digits = 2) =>
  (Number(value) || 0).toLocaleString('uz-UZ', { minimumFractionDigits: 0, maximumFractionDigits: digits })

function lineHref(line) {
  return line.kind === 'tracking' ? `/tracking/${line.source_id}` : `/ombor/ichki/transfer/${line.source_id}`
}

/** Ombor / Agent / Qo'shimcha / Jami ustunlari — pozitsiya, chiqim qatori va jami uchun bir xil. */
function CostCells({ row }) {
  return (
    <>
      <td className="ui-num">
        <Money2 usd={row.warehouse_usd} cny={row.warehouse_cny} />
      </td>
      <td className="ui-num">
        <Money2 usd={row.agent_usd} cny={row.agent_cny} />
      </td>
      <td className="ui-num">
        <Money2 usd={row.extra_usd} cny={row.extra_cny} />
      </td>
      <td className="ui-num">
        <strong>
          <Money2 usd={row.total_usd} cny={row.total_cny} />
        </strong>
      </td>
    </>
  )
}

const COST_HEADERS = (
  <>
    <th className="ui-num">Ombor</th>
    <th className="ui-num">Agent</th>
    <th className="ui-num">Qo&apos;shimcha</th>
    <th className="ui-num">Jami</th>
  </>
)

function ZayavkaReportDetailPage() {
  const { id } = useParams()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [notFound, setNotFound] = useState(false)

  useEffect(() => {
    let active = true
    setLoading(true)
    setNotFound(false)
    fetchZayavkaReportDetail(id)
      .then((data) => active && setDetail(data))
      .catch(() => {
        if (!active) return
        setDetail(null)
        setNotFound(true)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [id])

  const back = { to: '/hisobot/zayavkalar', label: 'Zayavkalar hisoboti' }

  if (loading) {
    return (
      <Page>
        <PageHeader title="Zayavka hisoboti" back={back} />
        <Skeleton rows={8} />
      </Page>
    )
  }
  if (notFound || !detail) {
    return (
      <Page>
        <PageHeader title="Zayavka hisoboti" back={back} />
        <EmptyState>Zayavka topilmadi</EmptyState>
      </Page>
    )
  }

  const { zayavka, positions, lines, totals } = detail
  const tenderUsd = zayavka.tender_amount_usd || 0
  const tenderCny = zayavka.tender_amount_cny || 0
  const diffNegative = detail.diff_usd < -0.004 || detail.diff_cny < -0.004
  const usedPct = tenderUsd > 0 ? (totals.total_usd / tenderUsd) * 100 : tenderCny > 0 ? (totals.total_cny / tenderCny) * 100 : 0
  const planned = zayavka.planned_cargo_quantity || 0
  const shippedPct = planned > 0 ? ((zayavka.shipped_cargo_quantity || 0) / planned) * 100 : 0

  return (
    <Page>
      <PageHeader
        title={`#${zayavka.id} · ${zayavka.general_name}`}
        subtitle={
          <>
            {zayavka.supplier_name || '—'} <span className="ui-arrow">→</span> {zayavka.receiver_name || '—'}
          </>
        }
        back={back}
        badges={<StatusPill color={zayavka.status_color}>{zayavka.status_name || zayavka.status}</StatusPill>}
        actions={
          <ButtonLink to={`/zayavka/${zayavka.id}`} variant="secondary" size="sm">
            Zayavka sahifasi
          </ButtonLink>
        }
      />

      <Stats>
        <Stat label="Tender summa" value={<Money2 usd={tenderUsd} cny={tenderCny} />} />
        <Stat label="Umumiy chiqim" value={<Money2 usd={totals.total_usd} cny={totals.total_cny} />} tone="warn">
          {(tenderUsd > 0 || tenderCny > 0) && (
            <>
              <Progress value={usedPct} tone={usedPct > 100 ? 'danger' : 'success'} />
              <span className="ui-muted ui-text-sm">Tenderdan {formatNumber(usedPct, 1)}% ishlatildi</span>
            </>
          )}
        </Stat>
        <Stat
          label="Farq (tender − chiqim)"
          value={<Money2 usd={detail.diff_usd} cny={detail.diff_cny} />}
          tone={diffNegative ? 'danger' : 'success'}
        />
      </Stats>

      <Card title="Ma'lumotlar" icon="📝">
        <InfoGrid
          items={[
            { label: 'Turi', value: zayavka.type || '—' },
            { label: 'Yuk yuklanish manzili', value: zayavka.region_name || '—' },
            { label: 'Yaratilgan', value: formatDate(zayavka.created_at) },
            { label: "Yuk tayyor bo'lish", value: formatDate(zayavka.cargo_ready_at) },
            {
              label: 'Ortilish',
              value: zayavka.loading_started_at
                ? `${formatDate(zayavka.loading_started_at)} — ${formatDate(zayavka.loading_completed_at, '…')}`
                : '—',
            },
            { label: 'Miqdor', value: formatNumber(zayavka.quantity) },
            { label: "Og'irlik", value: `${formatNumber(zayavka.weight)} kg` },
            { label: 'Hajm', value: `${formatNumber(zayavka.volume_m3, 3)} m³` },
            {
              label: "Jo'natilgan",
              value: (
                <>
                  {formatNumber(zayavka.shipped_cargo_quantity)} / {formatNumber(planned)}
                  <Progress value={shippedPct} />
                </>
              ),
            },
            { label: 'Tashqi omborda qabul', value: formatNumber(zayavka.accepted_cargo_quantity) },
            { label: 'Ichki omborda qabul', value: formatNumber(zayavka.accepted_ichki_quantity) },
            { label: 'Pozitsiyalar', value: positions.length },
          ]}
        />
      </Card>

      <Card title="Pozitsiyalar bo'yicha chiqimlar" icon="📦" count={positions.length}>
        {positions.length === 0 ? (
          <EmptyState>Pozitsiyalar yo&apos;q</EmptyState>
        ) : (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Mahsulot</th>
                  <th>Holati</th>
                  <th className="ui-num">Miqdor</th>
                  <th className="ui-num">Jo&apos;natilgan</th>
                  {COST_HEADERS}
                  <th className="ui-num">Birlik narxi</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((position) => (
                  <tr key={position.cargo_item_id}>
                    <td>
                      <Link to={`/zayavka/${zayavka.id}/cargo/${position.cargo_item_id}`} className="ui-link">
                        <strong>{position.name}</strong>
                      </Link>
                      <div className="ui-muted">
                        {[position.model, position.batch && `partiya ${position.batch}`].filter(Boolean).join(' · ') ||
                          `${formatNumber(position.weight)} kg · ${formatNumber(position.volume_m3, 3)} m³`}
                      </div>
                    </td>
                    <td>
                      <Badge plain>{getCargoLocationLabel(position.location_status)}</Badge>
                    </td>
                    <td className="ui-num">
                      {formatNumber(position.quantity)} {position.measurement_unit}
                    </td>
                    <td className="ui-num">{formatNumber(position.shipped_quantity)}</td>
                    <CostCells row={position} />
                    <td className="ui-num">
                      <Money2 usd={position.avg_unit_cost_usd} cny={position.avg_unit_cost_cny} />
                    </td>
                  </tr>
                ))}
                <tr className="ui-table__total">
                  <td colSpan={4}>Jami</td>
                  <CostCells row={totals} />
                  <td />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Card title="Chiqimlar tafsiloti" icon="🧾" count={lines.length}>
        {lines.length === 0 ? (
          <EmptyState>Bu zayavka bo&apos;yicha hali chiqim qilinmagan</EmptyState>
        ) : (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Sana</th>
                  <th>Manba</th>
                  <th>Mashina</th>
                  <th>Agent / Ombor</th>
                  <th>Mahsulot</th>
                  <th className="ui-num">Miqdor</th>
                  {COST_HEADERS}
                </tr>
              </thead>
              <tbody>
                {lines.map((line) => (
                  <tr key={line.id}>
                    <td>{formatDate(line.loading_date || line.created_at)}</td>
                    <td>
                      <Link to={lineHref(line)} className="ui-link">
                        <Badge tone={line.kind === 'tracking' ? 'info' : 'warn'}>
                          {line.kind === 'tracking' ? 'Tashish' : 'Transfer'} #{line.source_id}
                        </Badge>
                      </Link>
                    </td>
                    <td>{line.car_number ? <Plate>{line.car_number}</Plate> : '—'}</td>
                    <td>
                      {line.agent_name || '—'}
                      {line.warehouse_name && <div className="ui-muted">{line.warehouse_name}</div>}
                    </td>
                    <td>
                      {line.cargo_name}
                      {line.cargo_model && <div className="ui-muted">{line.cargo_model}</div>}
                    </td>
                    <td className="ui-num">
                      {formatNumber(line.shipped_quantity)} {line.measurement_unit}
                    </td>
                    <CostCells row={line} />
                  </tr>
                ))}
                <tr className="ui-table__total">
                  <td colSpan={6}>Jami</td>
                  <CostCells row={totals} />
                </tr>
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

export default ZayavkaReportDetailPage
