UPDATE routes
SET comment = 'Yuk turlarini ko''rish va yaratish'
WHERE route = '/api/yur-types';

UPDATE routes
SET comment = 'Yuk turini o''chirish'
WHERE route = '/api/yur-types/:id';
