  const errorMessages = {
  'invalid payload': 'Noto\'g\'ri ma\'lumot yuborildi',
  'invalid credentials': 'Login yoki parol noto\'g\'ri',
  'database error': 'Ma\'lumotlar bazasi xatosi',
  'user not found': 'Foydalanuvchi topilmadi',
  'username already exists': 'Bu foydalanuvchi nomi allaqachon mavjud',
  'password too short': 'Parol kamida 8 ta belgidan iborat bo\'lishi kerak',
  'cannot delete yourself': 'O\'zingizni o\'chirib bo\'lmaydi',
  'admin access required': 'Administrator huquqi talab qilinadi',
  'missing auth header': 'Avtorizatsiya talab qilinadi',
  'invalid token': 'Yaroqsiz token',
  'permission denied': 'Ruxsat yo\'q',
  'no permission': 'Ruxsat yo\'q',
  'short name already exists': 'Bu qisqa nom allaqachon mavjud',
  'unit not found': 'O\'lchov birligi topilmadi',
  'unit in use': 'O\'lchov birligi ishlatilmoqda, o\'chirib bo\'lmaydi',
  'measurement unit not found': 'O\'lchov birligi topilmadi',
  'yur type already exists': 'Bu yuk turi allaqachon mavjud',
  'yur type not found': 'Yuk turi topilmadi',
  'supplier already exists': 'Bu yetkazib beruvchi allaqachon mavjud',
  'supplier not found': 'Yetkazib beruvchi topilmadi',
  'supplier in use': 'Yetkazib beruvchi ishlatilmoqda, o\'chirib bo\'lmaydi',
  'receiver already exists': 'Bu qabul qiluvchi allaqachon mavjud',
  'receiver not found': 'Qabul qiluvchi topilmadi',
  'receiver in use': 'Qabul qiluvchi ishlatilmoqda, o\'chirib bo\'lmaydi',
  'zayavka not found': 'Zayavka topilmadi',
  'invalid document type': 'Hujjat turi noto\'g\'ri',
  'no images uploaded': 'RAM rasmlari yuklanmadi',
  'no files uploaded': 'Fayllar yuklanmadi',
  'only images allowed': 'Faqat rasm fayllari yuklanadi',
  'only png or pdf allowed': 'Faqat PNG yoki PDF fayllar yuklanadi',
  'only image or pdf allowed': 'Faqat rasm yoki PDF fayllar yuklanadi',
  'only image allowed': 'Faqat rasm fayllari yuklanadi',
  'status already exists': 'Bu status allaqachon mavjud',
  'status not found': 'Status topilmadi',
  'invalid load rule': 'Yuklash qoidasi noto\'g\'ri',
  'tracking not found': 'Tracking topilmadi',
  'cargo item not found': 'Yuk pozitsiyasi topilmadi',
  'cargo item already loaded': 'Bu yuk pozitsiyasi allaqachon ortilgan',
  'invalid cargo selection': 'Yuk pozitsiyalari noto\'g\'ri tanlangan',
  'no shipped cargo': 'Kamida bitta yuk uchun ortilgan miqdor kiriting',
  'invalid kirim quantities': 'Kirim miqdorlari noto\'g\'ri',
  'kirim comment required': 'Kelgan son kutilgandan farq qilsa, izoh yozish shart',
  'invalid exception code': 'Muammo kodi noto\'g\'ri',
  'kirim already complete': 'Bu yuk bo\'yicha kirim allaqachon yakunlangan',
  'exception not found': 'Muammo topilmadi',
  'balance item not found': 'Balans yuk topilmadi',
  'balance item not available': 'Bu yuk chiqarish uchun mavjud emas',
  'invalid chiqim quantity': "Chiqim miqdori noto'g'ri",
  'chiqim receiver required': 'Mijozni tanlang',
  'chiqim receiver not found': 'Mijoz topilmadi',
  'chiqim transport required': 'Mashina raqamini kiriting',
  'invalid exception status': 'Muammo statusi noto\'g\'ri',
  'cargo has open exception': 'Yukda ochiq muammo bor, ortib bo\'lmaydi',
  'invalid loading date': 'Ortilish sanasi noto\'g\'ri',
  'invalid cargo ready at': 'Yuk tayyor bo\'lish sanasi noto\'g\'ri',
  'weight capacity exceeded': 'Yuk og\'irligi mashina limitidan oshib ketdi',
  'amount mismatch': 'Umumiy summa va mahsulotlar yig\'indisi mos emas',
  'invalid usd_cny_rate': 'USD/CNY kursi noto\'g\'ri',
  'extra costs locked': "To'lov qilingan, qo'shimcha xarajat qo'shib bo'lmaydi",
  'cash movement not found': 'Moliya harakati topilmadi',
  'cash movement already voided': 'Bu harakat allaqachon bekor qilingan',
  'cash movement void window expired': 'Bekor qilish muddati tugagan (2 daqiqa)',
  'amount exceeds remaining': "Summa qoldiqdan oshib ketdi",
  'agent advance insufficient': "Agent avansida mablag' yetarli emas",
  'agent advance already used': "Avansdan to'lov qilingan, uni bekor qilib bo'lmaydi",
  'invalid amount': "Summa noto'g'ri",
  'invalid cash movement': "To'lov ma'lumotlari noto'g'ri",
  'invalid file type': 'Fayl turi noto\'g\'ri',
  'truck already exists': 'Bu nomerli fura allaqachon mavjud',
  'truck plate belongs to deleted truck':
    "Bu nomer o'chirilgan furaga tegishli — uni \"Yangi fura\" orqali qayta kiriting (tiklanadi)",
  'truck not found': 'Fura topilmadi',
  'truck required': 'Furani tanlang',
  'trip not found': 'Tashish topilmadi',
  'trip not arrived': "Baho faqat yetib borgan tashishga qo'yiladi",
  'invalid rating': "Baho noto'g'ri",
  'invalid arrival date': "Yetib borish sanasi noto'g'ri (ortilishdan oldin bo'lmasin)",
  'gps device not found': "Bunday GPS qurilma bazada yo'q",
  'device not connected': "GPS qurilma hozir serverga ulanmagan (offline)",
  'device did not reply': 'GPS qurilma javob bermadi',
  'gps tcp server is disabled': "GPS server o'chirilgan",
  'imei and minutes (1-720) required': "Interval 1 dan 720 daqiqagacha bo'lishi kerak",
}

const successMessages = {
  'password updated': 'Parol muvaffaqiyatli yangilandi',
  'password too short': 'Parol kamida 8 ta belgidan iborat bo\'lishi kerak',
  'user deleted': 'Foydalanuvchi muvaffaqiyatli o\'chirildi',
  'truck deleted': "Fura o'chirildi",
  'trip rated': 'Saqlandi',
  'arrival updated': 'Yetib borish sanasi saqlandi',
}

function translateMessage(message, dictionary, fallback) {
  if (!message) {
    return fallback
  }
  return dictionary[message] || message
}

export function getErrorMessage(error) {
  if (error.response?.status === 403) {
    const routeName = error.response?.data?.route_name
    if (routeName) {
      return `Ruxsat yo'q: ${routeName}`
    }
  }

  const backendMessage = error.response?.data?.error
  if (backendMessage) {
    return translateMessage(backendMessage, errorMessages, 'So\'rov bajarilmadi')
  }

  if (error.message === 'Network Error') {
    return 'Server bilan bog\'lanib bo\'lmadi'
  }

  return 'So\'rov bajarilmadi'
}

export function getSuccessMessage(response) {
  const data = response.data
  const backendMessage = data?.message

  if (backendMessage) {
    return translateMessage(backendMessage, successMessages, backendMessage)
  }

  const method = response.config.method?.toUpperCase()
  const url = response.config.url || ''

  if (method === 'POST' && url.endsWith('/gps/eco')) {
    return `Eco rejim yoqildi${data?.reply ? `: ${data.reply}` : ''}`
  }
  if (method === 'POST' && url.endsWith('/gps/usb/configure')) {
    return `GPS qurilma sozlandi${data?.result?.imei ? ` (IMEI ${data.result.imei})` : ''}`
  }
  if (method === 'POST' && url.endsWith('/auth/login')) {
    return 'Muvaffaqiyatli kirildi'
  }
  if (method === 'POST' && url.endsWith('/users')) {
    return 'Foydalanuvchi muvaffaqiyatli yaratildi'
  }
  if (method === 'POST' && url.endsWith('/zayavkas')) {
    return 'Zayavka muvaffaqiyatli yaratildi'
  }
  if (method === 'POST' && url.includes('/ram-images')) {
    return 'RAM rasmlari muvaffaqiyatli yuklandi'
  }
  if (method === 'POST' && url.includes('/documents')) {
    return 'Hujjatlar muvaffaqiyatli yuklandi'
  }
  if (method === 'DELETE' && url.includes('/documents')) {
    return "Hujjat muvaffaqiyatli o'chirildi"
  }
  if (method === 'POST' && url.includes('/trackings/') && url.includes('/files')) {
    return 'Fayllar muvaffaqiyatli yuklandi'
  }
  if (method === 'DELETE' && url.includes('/trackings/') && url.includes('/files')) {
    return "Fayl muvaffaqiyatli o'chirildi"
  }
  if (method === 'POST' && url.includes('/extra-costs')) {
    return "Qo'shimcha xarajat qo'shildi"
  }
  if (method === 'POST' && url.endsWith('/measurement-units')) {
    return 'O\'lchov birligi muvaffaqiyatli yaratildi'
  }
  if (method === 'DELETE' && url.includes('/measurement-units/')) {
    return 'O\'lchov birligi muvaffaqiyatli o\'chirildi'
  }
  if (method === 'POST' && url.endsWith('/yur-types')) {
    return 'Yuk turi muvaffaqiyatli yaratildi'
  }
  if (method === 'DELETE' && url.includes('/yur-types/')) {
    return 'Yuk turi muvaffaqiyatli o\'chirildi'
  }
  if (method === 'POST' && url.endsWith('/suppliers')) {
    return 'Yetkazib beruvchi muvaffaqiyatli yaratildi'
  }
  if (method === 'DELETE' && url.includes('/suppliers/')) {
    return 'Yetkazib beruvchi muvaffaqiyatli o\'chirildi'
  }
  if (method === 'POST' && url.endsWith('/receivers')) {
    return 'Qabul qiluvchi muvaffaqiyatli yaratildi'
  }
  if (method === 'DELETE' && url.includes('/receivers/')) {
    return 'Qabul qiluvchi muvaffaqiyatli o\'chirildi'
  }
  if (method === 'PATCH' && url.includes('/password')) {
    return 'Parol muvaffaqiyatli yangilandi'
  }
  if (method === 'PATCH' && url.includes('/users/')) {
    return 'Role muvaffaqiyatli yangilandi'
  }
  if (method === 'DELETE' && url.includes('/users/')) {
    return 'Foydalanuvchi muvaffaqiyatli o\'chirildi'
  }
  if (method === 'PUT' && url.includes('/permissions/')) {
    return data?.allowed ? 'Ruxsat berildi' : 'Ruxsat olindi'
  }
  if (method === 'POST' && url.includes('/permission/')) {
    return data?.status ? 'Ruxsat berildi' : 'Ruxsat olindi'
  }
  if (method === 'POST' && url.endsWith('/zayavka-statuses')) {
    return 'Status muvaffaqiyatli yaratildi'
  }
  if (method === 'DELETE' && url.includes('/zayavka-statuses/')) {
    return 'Status muvaffaqiyatli o\'chirildi'
  }
  if (method === 'POST' && url.endsWith('/trucks')) {
    return data?.truck?.restored ? "Avval o'chirilgan fura tiklandi" : 'Fura yaratildi'
  }
  if (method === 'PUT' && url.includes('/trucks/')) {
    return 'Fura saqlandi'
  }
  if (url.includes('/trucks/') && url.includes('/files')) {
    return method === 'DELETE' ? "Fayl o'chirildi" : 'Fayllar yuklandi'
  }
  if (method === 'POST' && url.endsWith('/trackings')) {
    return 'Tracking muvaffaqiyatli yaratildi'
  }
  if (method === 'POST' && url.includes('/trackings/') && url.includes('/files')) {
    return 'Fayllar muvaffaqiyatli yuklandi'
  }

  return 'Amal muvaffaqiyatli bajarildi'
}
