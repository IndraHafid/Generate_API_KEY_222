const express = require('express');
const mysql = require('mysql2');
const crypto = require('crypto');
const cors = require('cors');

const app = express();
const port = 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Koneksi ke database MySQL
const db = mysql.createConnection({
  host: 'localhost',
  user: 'root',
  password: 'Vm.fidzz22',
  database: 'api_key',
  port: 3308 // pastikan ini sesuai port MySQL lo
});

db.connect((err) => {
  if (err) {
    console.error('❌ Gagal konek ke database:', err);
    process.exit(1);
  }
  console.log('✅ Terhubung ke database MySQL');
});

// Buat tabel kalau belum ada
db.query(`
  CREATE TABLE IF NOT EXISTS api_keys (
    id INT AUTO_INCREMENT PRIMARY KEY,
    api_key VARCHAR(128) NOT NULL,
    key_name VARCHAR(100),
    key_scope VARCHAR(50),
    expiry VARCHAR(20),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
  )
`, (err) => {
  if (err) console.error('Gagal membuat tabel:', err);
});

// ✅ Generate API Key dan simpan ke DB
app.post('/generate-key', (req, res) => {
  console.log('📩 Body diterima:', req.body); // buat debug

  const { keyName, keyScope, expiry } = req.body;

  if (!keyName || !keyScope || !expiry) {
    return res.status(400).json({ success: false, message: 'Semua field wajib diisi' });
  }

  const apiKey = 'pk_' + crypto.randomBytes(32).toString('hex');

  const sql = 'INSERT INTO api_keys (api_key, key_name, key_scope, expiry) VALUES (?, ?, ?, ?)';
  db.query(sql, [apiKey, keyName, keyScope, expiry], (err, result) => {
    if (err) {
      console.error('❌ Error MySQL:', err);
      return res.status(500).json({ success: false, message: 'Gagal membuat API Key.' });
    }

    console.log('✅ API Key berhasil disimpan:', apiKey);

    res.status(201).json({
      success: true,
      message: 'API Key berhasil dibuat dan disimpan ke database',
      data: { id: result.insertId, apiKey }
    });
  });
});

// ✅ Ambil semua key
app.get('/keys', (req, res) => {
  db.query('SELECT * FROM api_keys', (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'Gagal mengambil data' });
    res.json({ success: true, data: results });
  });
});

// ✅ Validasi key
app.post('/validate-key', (req, res) => {
  const { apiKey } = req.body;
  if (!apiKey) return res.status(400).json({ success: false, message: 'API Key wajib dikirim' });

  db.query('SELECT * FROM api_keys WHERE api_key = ?', [apiKey], (err, results) => {
    if (err) return res.status(500).json({ success: false, message: 'Kesalahan server' });
    if (results.length === 0)
      return res.status(404).json({ success: false, message: 'API Key tidak valid' });
    res.status(200).json({ success: true, message: 'API Key valid', data: results[0] });
  });
});

// ✅ Hapus key
app.delete('/delete-key/:id', (req, res) => {
  const { id } = req.params;
  db.query('DELETE FROM api_keys WHERE id = ?', [id], (err, result) => {
    if (err) return res.status(500).json({ success: false, message: 'Gagal menghapus key' });
    if (result.affectedRows === 0)
      return res.status(404).json({ success: false, message: 'ID tidak ditemukan' });
    res.json({ success: true, message: 'Key berhasil dihapus' });
  });
});

app.listen(port, () => console.log(`🚀 Server berjalan di http://localhost:${port}`));
