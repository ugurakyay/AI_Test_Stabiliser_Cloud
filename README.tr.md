## Lokal geliştirme

### Önkoşullar
- macOS veya Linux
- [Homebrew](https://brew.sh) (yalnızca macOS)
- Git

### Tek komutla kurulum

Repoyu klonlayıp çalıştırın:

```bash
npm run setup
```

Bu komut otomatik olarak:
- Node.js sürümünü kontrol eder (20+ zorunlu, 22+ önerilir),
- PostgreSQL yoksa kurar ve başlatır,
- `healerdb` veritabanını oluşturur,
- API ve dashboard bağımlılıklarını kurar,
- gerekiyorsa `.env.example` dosyasından `.env` oluşturur,
- veritabanını seed eder,
- `../ai-test-stabilizer/.env` ve `dashboard/.env` dosyalarını yazar,
- API'yi (`http://localhost:3000`) ve dashboard'u (`http://localhost:5173`) başlatır.

### Servisleri durdurma

```bash
npm run stop
```

### Seed verisini sıfırlama

```bash
npm run seed:reset
```

### Manuel notlar
- LLM önerilerini aktif etmek için `.env` içine `ANTHROPIC_API_KEY` ekleyin.
- `../ai-test-stabilizer` klasoru yoksa, komut çıktısındaki env değerlerini manuel kopyalayın.
