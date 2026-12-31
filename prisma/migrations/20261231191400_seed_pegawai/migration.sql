-- Isi awal data pegawai dari daftar contoh yang sebelumnya dipakai formulir permintaan.
INSERT INTO "Employee" ("id", "name", "active", "createdAt", "updatedAt") VALUES
    ('seed-pegawai-ahmad-fauzi', 'Ahmad Fauzi', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-agus-setiawan', 'Agus Setiawan', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-budi-santoso', 'Budi Santoso', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-dewi-lestari', 'Dewi Lestari', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-nur-hidayah', 'Nur Hidayah', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-putri-maharani', 'Putri Maharani', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-rizky-pratama', 'Rizky Pratama', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('seed-pegawai-siti-aminah', 'Siti Aminah', true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;
