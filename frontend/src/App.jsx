import { lazy, Suspense } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import './styles/ui.css'
import AppLayout from './components/AppLayout'
import { AuthProvider } from './contexts/AuthContext'
import { ToastProvider } from './contexts/ToastContext'
import ProtectedRoute from './routes/ProtectedRoute'
import AdminRoute from './routes/AdminRoute'

const HomePage = lazy(() => import('./pages/HomePage'))
const LoginPage = lazy(() => import('./pages/LoginPage'))
const UsersPage = lazy(() => import('./pages/UsersPage'))
const UserDetailPage = lazy(() => import('./pages/UserDetailPage'))
const ZayavkaCreatePage = lazy(() => import('./pages/ZayavkaCreatePage'))
const ZayavkaDetailPage = lazy(() => import('./pages/ZayavkaDetailPage'))
const ZayavkaCargoDetailPage = lazy(() => import('./pages/ZayavkaCargoDetailPage'))
const ZayavkaListPage = lazy(() => import('./pages/ZayavkaListPage'))
const ZayavkaAlertsPage = lazy(() => import('./pages/ZayavkaAlertsPage'))
const MeasurementUnitsPage = lazy(() => import('./pages/MeasurementUnitsPage'))
const YurTypesPage = lazy(() => import('./pages/YurTypesPage'))
const SuppliersPage = lazy(() => import('./pages/SuppliersPage'))
const ReceiversPage = lazy(() => import('./pages/ReceiversPage'))
const TrackingCreatePage = lazy(() => import('./pages/TrackingCreatePage'))
const TrackingListPage = lazy(() => import('./pages/TrackingListPage'))
const TrackingDetailPage = lazy(() => import('./pages/TrackingDetailPage'))
const ZayavkaStatusesPage = lazy(() => import('./pages/ZayavkaStatusesPage'))
const WarehousesPage = lazy(() => import('./pages/WarehousesPage'))
const AgentsPage = lazy(() => import('./pages/AgentsPage'))
const RegionsPage = lazy(() => import('./pages/RegionsPage'))
const ChinaTruckSettingsPage = lazy(() => import('./pages/ChinaTruckSettingsPage'))
const UzbekistanTruckSettingsPage = lazy(() => import('./pages/UzbekistanTruckSettingsPage'))
const UsdCurrencyPage = lazy(() => import('./pages/UsdCurrencyPage'))
const KirimCreatePage = lazy(() => import('./pages/KirimCreatePage'))
const KirimZayavkaDetailPage = lazy(() => import('./pages/KirimZayavkaDetailPage'))
const WarehouseExceptionsPage = lazy(() => import('./pages/WarehouseExceptionsPage'))
const BalansPage = lazy(() => import('./pages/BalansPage'))
const BalansItemDetailPage = lazy(() => import('./pages/BalansItemDetailPage'))
const ChiqimCreatePage = lazy(() => import('./pages/ChiqimCreatePage'))
const TransferToIchkiPage = lazy(() => import('./pages/TransferToIchkiPage'))
const ChinaTransitPage = lazy(() => import('./pages/ChinaTransitPage'))
const GpsTestPage = lazy(() => import('./pages/GpsTestPage'))
const IchkiKirimPage = lazy(() => import('./pages/IchkiKirimPage'))
const TransferDetailPage = lazy(() => import('./pages/TransferDetailPage'))
const AgentReportPage = lazy(() => import('./pages/AgentReportPage'))
const TrucksPage = lazy(() => import('./pages/TrucksPage'))
const TruckReportPage = lazy(() => import('./pages/TruckReportPage'))
const ZayavkaReportPage = lazy(() => import('./pages/ZayavkaReportPage'))
const ZayavkaReportDetailPage = lazy(() => import('./pages/ZayavkaReportDetailPage'))
const MoliyaKirimPage = lazy(() => import('./pages/MoliyaKirimPage'))
const MoliyaChiqimPage = lazy(() => import('./pages/MoliyaChiqimPage'))
const MoliyaOmborPage = lazy(() => import('./pages/MoliyaOmborPage'))
const MoliyaOmborDetailPage = lazy(() => import('./pages/MoliyaOmborDetailPage'))
const MoliyaChiqimDetailPage = lazy(() => import('./pages/MoliyaChiqimDetailPage'))
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'))

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Suspense fallback={<div className="ui-page-loading">Yuklanmoqda...</div>}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route element={<ProtectedRoute />}>
                <Route element={<AppLayout />}>
                <Route path="/" element={<HomePage />} />
                <Route element={<AdminRoute />}>
                  <Route path="/admin/users" element={<UsersPage />} />
                  <Route path="/admin/users/:id" element={<UserDetailPage />} />
                </Route>
                <Route path="/zayavka/yaratish" element={<ZayavkaCreatePage />} />
                <Route path="/zayavka/royhat" element={<ZayavkaListPage />} />
                <Route path="/zayavka/alerts" element={<ZayavkaAlertsPage />} />
                <Route path="/zayavka/:id" element={<ZayavkaDetailPage />} />
                <Route path="/zayavka/:id/cargo/:cargoItemId" element={<ZayavkaCargoDetailPage />} />
                <Route path="/tools/olchov-birliklari" element={<MeasurementUnitsPage />} />
                <Route path="/tools/yur-turlari" element={<YurTypesPage />} />
                <Route path="/tools/yetkazib-beruvchi" element={<SuppliersPage />} />
                <Route path="/tools/qabul-qiluvchi" element={<ReceiversPage />} />
                <Route path="/tools/zayavka-statuslari" element={<ZayavkaStatusesPage />} />
                <Route path="/tools/tashqi-omborlar" element={<WarehousesPage warehouseType="tashqi" />} />
                <Route path="/tools/ichki-omborlar" element={<WarehousesPage warehouseType="ichki" />} />
                <Route path="/tools/omborlar" element={<Navigate to="/tools/tashqi-omborlar" replace />} />
                <Route path="/tools/agentlar" element={<AgentsPage />} />
                <Route path="/tools/furalar" element={<TrucksPage />} />
                <Route path="/tools/regionlar" element={<RegionsPage />} />
                <Route path="/tools/xitoy-yuk-mashinasi" element={<ChinaTruckSettingsPage />} />
                <Route path="/tools/uzb-yuk-mashinasi" element={<UzbekistanTruckSettingsPage />} />
                <Route path="/tools/usd-kurs" element={<UsdCurrencyPage />} />
                <Route path="/gps/test" element={<GpsTestPage />} />
                <Route path="/tracking/yaratish" element={<TrackingCreatePage />} />
                <Route path="/tracking/royhat" element={<TrackingListPage />} />
                <Route path="/tracking/:id" element={<TrackingDetailPage />} />
                <Route path="/tracking/:id/tahrir" element={<TrackingCreatePage />} />
                <Route path="/hisobot/agentlar" element={<AgentReportPage />} />
                <Route path="/hisobot/furalar" element={<TruckReportPage />} />
                <Route path="/hisobot/zayavkalar" element={<ZayavkaReportPage />} />
                <Route path="/hisobot/zayavkalar/:id" element={<ZayavkaReportDetailPage />} />
                <Route path="/moliya" element={<Navigate to="/moliya/kirim" replace />} />
                <Route path="/moliya/kirim" element={<MoliyaKirimPage />} />
                <Route path="/moliya/chiqim" element={<MoliyaChiqimPage />} />
                <Route path="/moliya/ombor" element={<MoliyaOmborPage />} />
                <Route path="/moliya/ombor/:kind/:id" element={<MoliyaOmborDetailPage />} />
                <Route path="/moliya/chiqim/:kind/:id" element={<MoliyaChiqimDetailPage />} />
                <Route path="/ombor/kirim-yaratish" element={<KirimCreatePage />} />
                <Route
                  path="/ombor/kirim-yaratish/:warehouseId/zayavka/:zayavkaId"
                  element={<KirimZayavkaDetailPage />}
                />
                <Route path="/ombor/muammolar" element={<WarehouseExceptionsPage warehouseType="tashqi" />} />
                <Route path="/ombor/balans" element={<BalansPage warehouseType="tashqi" />} />
                <Route
                  path="/ombor/balans/:warehouseId/:balanceItemId"
                  element={<BalansItemDetailPage warehouseType="tashqi" />}
                />
                <Route path="/ombor/chiqim-ichki" element={<TransferToIchkiPage />} />
                <Route path="/ombor/xitoy-tranzit" element={<ChinaTransitPage />} />
                <Route path="/ombor/xitoy-tranzit/:id" element={<TransferDetailPage />} />
                <Route path="/ombor/ichki/kirim" element={<IchkiKirimPage />} />
                <Route path="/ombor/ichki/transfer/:id" element={<TransferDetailPage />} />
                <Route path="/ombor/ichki/chiqim" element={<ChiqimCreatePage warehouseType="ichki" />} />
                <Route path="/ombor/ichki/balans" element={<BalansPage warehouseType="ichki" />} />
                <Route
                  path="/ombor/ichki/balans/:warehouseId/:balanceItemId"
                  element={<BalansItemDetailPage warehouseType="ichki" />}
                />
                <Route
                  path="/ombor/ichki/muammolar"
                  element={<WarehouseExceptionsPage warehouseType="ichki" />}
                />
                <Route path="/404" element={<NotFoundPage />} />
                <Route path="*" element={<NotFoundPage />} />
                </Route>
              </Route>
            </Routes>
          </Suspense>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
