package routecomments

import (
	"context"
	"database/sql"
	"fmt"
)

type RouteComment struct {
	Route   string
	Comment string
}

func All() []RouteComment {
	return []RouteComment{
		{Route: "/api/profile", Comment: "Joriy foydalanuvchi profili"},
		{Route: "/api/dashboard", Comment: "Bosh sahifa dashboard (furalar, ombor, moliya, alertlar)"},
		{Route: "/api/shipments", Comment: "Yuk tashishlar ro'yxatini ko'rish"},
		{Route: "/api/zayavkas", Comment: "Yangi zayavka yaratish"},
		{Route: "/api/zayavkas/active", Comment: "Active zayavkalar ro'yxatini ko'rish"},
		{Route: "/api/zayavkas/:id", Comment: "Zayavka to'liq ma'lumotlarini ko'rish"},
		{Route: "/api/zayavkas/:id/rename", Comment: "Ortilgandan keyin zayavka yuk nomi/model/izohini tahrirlash"},
		{Route: "/api/zayavkas/:id/exceptions", Comment: "Zayavka yuklari bo'yicha muammolarni ko'rish"},
		{Route: "/api/zayavkas/:id/cargo/:cargoItemId/detail", Comment: "Zayavka yuk pozitsiyasining to'liq ma'lumotlarini ko'rish"},
		{Route: "/api/zayavkas/:id/documents", Comment: "Zayavka yuk mashina hujjatlarini ko'rish va yuklash"},
		{Route: "/api/yur-types", Comment: "Yuk turlarini ko'rish va yaratish"},
		{Route: "/api/yur-types/:id", Comment: "Yuk turini o'chirish"},
		{Route: "/api/suppliers", Comment: "Yetkazib beruvchilarni ko'rish va yaratish"},
		{Route: "/api/suppliers/:id", Comment: "Yetkazib beruvchini o'chirish"},
		{Route: "/api/receivers", Comment: "Qabul qiluvchilarni ko'rish va yaratish"},
		{Route: "/api/receivers/:id", Comment: "Qabul qiluvchini o'chirish"},
		{Route: "/api/warehouses", Comment: "Omborlarni ko'rish va yaratish"},
		{Route: "/api/warehouses/:id", Comment: "Omborni o'chirish"},
		{Route: "/api/warehouses/:id/cargo", Comment: "Omborga tegishli yuklar ro'yxatini ko'rish"},
		{Route: "/api/warehouses/:id/balance", Comment: "Ombor balansidagi yuklar ro'yxatini ko'rish"},
		{Route: "/api/warehouses/:id/balance/:balanceItemId", Comment: "Ombor balans yukining to'liq ma'lumotlarini ko'rish"},
		{Route: "/api/warehouses/:id/kirim/recent", Comment: "Omborning oxirgi kirimlarini ko'rish"},
		{Route: "/api/warehouses/:id/kirim/transactions", Comment: "Ombor kirim tranzaksiyalari tarixini ko'rish"},
		{Route: "/api/warehouses/:id/exceptions", Comment: "Ombor kirim muammolarini ko'rish"},
		{Route: "/api/warehouse-exceptions/:id/resolve", Comment: "Kirim muammosini yopish"},
		{Route: "/api/warehouses/:id/zayavkas/:zayavkaId", Comment: "Ombordagi zayavka kirim ma'lumotlarini ko'rish"},
		{Route: "/api/warehouses/:id/kirim", Comment: "Omborga yuk qabul qilish"},
		{Route: "/api/warehouses/:id/chiqim", Comment: "Ombordan yuk chiqarish"},
		{Route: "/api/warehouses/:id/chiqim/recent", Comment: "Omborning oxirgi chiqimlarini ko'rish"},
		{Route: "/api/warehouse-transfers", Comment: "Tashqi ombordan ichki omborga yuk ortish"},
		{Route: "/api/warehouse-transfers/:id", Comment: "Transfer ma'lumotlarini ko'rish"},
		{Route: "/api/warehouse-transfers/:id/files", Comment: "Transfer transport/haydovchi hujjatlarini yuklash"},
		{Route: "/api/warehouses/:id/transfers/pending", Comment: "Ichki ombor uchun yo'ldagi transferlar"},
		{Route: "/api/warehouses/:id/transfers/:transferId/kirim", Comment: "Ichki omborda transfer yukini qabul qilish"},
		{Route: "/api/agents", Comment: "Agentlarni ko'rish va yaratish"},
		{Route: "/api/agents/:id", Comment: "Agentni o'chirish"},
		{Route: "/api/cash-movements/kirim", Comment: "Moliya kirim: ro'yxat va yaratish"},
		{Route: "/api/cash-movements/chiqim", Comment: "Moliya chiqim: ro'yxat va yaratish"},
		{Route: "/api/cash-movements", Comment: "Moliya harakatlari (eski)"},
		{Route: "/api/cash-movements/summary", Comment: "Moliya qoldig'ini ko'rish"},
		{Route: "/api/cash-movements/payable", Comment: "Moliya agent to'lanishi kerak bo'lgan yozuvlar"},
		{Route: "/api/cash-movements/payable-detail", Comment: "Moliya agent to'lov detal sahifasi"},
		{Route: "/api/cash-movements/payable-warehouse-detail", Comment: "Moliya ombor to'lov detal sahifasi"},
		{Route: "/api/cash-movements/receiver-unpaid", Comment: "Moliya mijoz to'lanmagan trackinglar"},
		{Route: "/api/cash-movements/receiver-pay", Comment: "Moliya: mijoz nomidan agent/ombor to'lovi"},
		{Route: "/api/cash-movements/:id/void", Comment: "Moliya harakatini bekor qilish"},
		{Route: "/api/finance/view-tracking-amounts", Comment: "Pul ko'rinishi: tracking summalari"},
		{Route: "/api/finance/view-warehouse-costs", Comment: "Pul ko'rinishi: ombor / transfer xarajatlari"},
		{Route: "/api/reports/agents", Comment: "Agent hisobotini ko'rish"},
		{Route: "/api/trucks", Comment: "Furalarni ko'rish va yaratish"},
		{Route: "/api/trucks/:id", Comment: "Furani tahrirlash va o'chirish"},
		{Route: "/api/trucks/:id/files", Comment: "Fura (haydovchi guvohnomasi) fayllarini yuklash va o'chirish"},
		{Route: "/api/reports/trucks", Comment: "Furalar hisoboti (tashishlar ro'yxati)"},
		{Route: "/api/reports/trucks/:kind/:id/rating", Comment: "Tashishga baho va izoh qo'yish"},
		{Route: "/api/reports/trucks/:kind/:id/arrival", Comment: "Tashishning haqiqiy yetib borish sanasini tuzatish"},
		{Route: "/api/reports/zayavkas", Comment: "Zayavkalar hisoboti (tender va chiqimlar)"},
		{Route: "/api/reports/zayavkas/:id", Comment: "Zayavka hisoboti tafsiloti (pozitsiyalar bo'yicha chiqimlar)"},
		{Route: "/api/gps/locations", Comment: "GPS qurilmalarining oxirgi holatini xaritada ko'rish"},
		{Route: "/api/gps/eco", Comment: "GPS qurilmasini eco (har N daqiqada) rejimga o'tkazish"},
		{Route: "/api/gps/usb", Comment: "USB ga ulangan GPS qurilma va oxirgi server adresini ko'rish"},
		{Route: "/api/gps/usb/configure", Comment: "USB orqali GPS qurilmaga server adresini yozish"},
		{Route: "/api/gps/zayavka/:id", Comment: "Zayavkaga biriktirilgan GPS qurilmalar yo'lini ko'rish"},
		{Route: "/api/gps/tracking/:id", Comment: "Trackingga biriktirilgan GPS qurilmalar yo'lini ko'rish"},
		{Route: "/api/gps/devices", Comment: "O'z serverimizga ulangan GPS qurilmalar holatini ko'rish"},
		{Route: "/api/gps/command", Comment: "GPS qurilmasiga buyruq yuborish (masalan TIMER#, PARAM#)"},
		{Route: "/api/regions", Comment: "Regionlarni ko'rish va yaratish"},
		{Route: "/api/regions/:id", Comment: "Regionni o'chirish"},
		{Route: "/api/measurement-units", Comment: "O'lchov birliklari ro'yxatini ko'rish va yaratish"},
		{Route: "/api/measurement-units/:id", Comment: "O'lchov birligini o'chirish"},
		{Route: "/api/admin/dashboard", Comment: "Administrator panel ko'rsatkichlari"},
		{Route: "/api/admin/users", Comment: "Foydalanuvchilar ro'yxatini ko'rish va yangi foydalanuvchi yaratish"},
		{Route: "/api/admin/users/:id", Comment: "Foydalanuvchi ma'lumotlarini ko'rish, role va parolni o'zgartirish"},
		{Route: "/api/admin/users/:id/password", Comment: "Foydalanuvchi parolini yangilash"},
		{Route: "/api/admin/users/:id/permissions", Comment: "Foydalanuvchi route ruxsatlarini ko'rish"},
		{Route: "/api/admin/users/permission/:id", Comment: "Foydalanuvchi route ruxsatlarini o'zgartirish"},
	}
}

func Apply(ctx context.Context, db *sql.DB, dryRun bool) (int, error) {
	items := All()
	count := len(items)

	tx, err := db.BeginTx(ctx, nil)
	if err != nil {
		return 0, err
	}
	defer tx.Rollback()

	for _, item := range items {
		if dryRun {
			fmt.Printf("route=%s comment=%s\n", item.Route, item.Comment)
			continue
		}

		res, err := tx.ExecContext(ctx, `UPDATE routes SET comment = $2 WHERE route = $1`, item.Route, item.Comment)
		if err != nil {
			return count, err
		}
		affected, err := res.RowsAffected()
		if err != nil {
			return count, err
		}
		if affected == 0 {
			if _, err := tx.ExecContext(
				ctx,
				`INSERT INTO routes (route, comment) VALUES ($1, $2)`,
				item.Route,
				item.Comment,
			); err != nil {
				return count, err
			}
		}
	}

	if dryRun {
		return count, nil
	}
	if err := tx.Commit(); err != nil {
		return count, err
	}
	return count, nil
}
