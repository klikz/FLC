ALTER TABLE routes ADD COLUMN IF NOT EXISTS comment TEXT NOT NULL DEFAULT '';

UPDATE routes SET comment = 'Tizimga kirgandan keyingi asosiy sahifa' WHERE path = '/';
UPDATE routes SET comment = 'Foydalanuvchilar ro''yxatini ko''rish va yangi foydalanuvchi yaratish' WHERE path = '/admin/users';
UPDATE routes SET comment = 'Foydalanuvchi ma''lumotlarini ko''rish, role va parolni o''zgartirish' WHERE path = '/admin/users/:id';
