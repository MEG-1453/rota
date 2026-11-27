# Rota

**Öğrenciler için kariyer ve başvuru takip uygulaması.** Yarışmalar, burslar, yurt dışı programlar, dil sınavları ve kendi hedeflerin tek ekranda; kendi bilgisayarında, internete ihtiyaç duymadan çalışır.

![Odak görünümü](docs/ekran-odak.png)

## Neler yapabilirsin?

- **Odak:** En önemli hedeflerini üç grupta takip et: *önce bunlar* (anahtar işler), *elde tutulur sonuçlar* ve *bonus*. Her kartta ilerleme çubuğu, **sıradaki adım**, seni bekleten ön koşullar ve iş bitince **elinde kalacak kanıt** görünür.
- **Liste:** Bütün işler aylara göre sıralı; tarih, kalan gün ve durum tek bakışta.
- **Zaman çizelgesi:** Her iş kendi satırında: hazırlık dönemi, tamamlanan adımlar ve son tarih. Fareyle tutup sürükleyerek gezin; **Tümünü sığdır** ile bütün dönemi tek ekranda gör.
- **Ayrıntı paneli:** Ne olduğu, neden önemli olduğu, gereksinimler, resmî bağlantı, işaretlenebilir adımlar ve notlar.
- **Etiketler:** Kesin / tahmini son tarih, kazanma şansı (★ az rakip), odak hedefi.
- **Anlayış kontrolü:** Her iş için "kendi cümlemle" açıklama alanı ve "yardım almadan anlatabiliyorum" işareti.
- Açık ve koyu tema, telefon genişliğinde düzgün görünüm.

![Zaman çizelgesi](docs/ekran-cizelge.png)

## Kurulum

Tek gereksinim **[Node.js](https://nodejs.org) 18 veya üstü**. Başka hiçbir paket kurulmaz.

```bash
git clone https://github.com/MEG-1453/rota.git
cd rota
```

**Windows:** `baslat.bat` dosyasına çift tıkla. Uygulama Chrome veya Edge'de kendi penceresinde açılır.
Masaüstüne simge eklemek için PowerShell'de bir kez çalıştır:

```powershell
powershell -ExecutionPolicy Bypass -File kisayol-olustur.ps1
```

**macOS / Linux:**

```bash
./baslat.sh
```

**Elle başlatmak istersen:**

```bash
node server.js
# tarayıcıda aç: http://127.0.0.1:4321
```

Farklı bir port için: `PORT=5000 node server.js` (Windows'ta: `set PORT=5000 && node server.js`).

## Verilerin nerede?

- İlk açılışta `data/ornek.json` içindeki **örnek kartlar** yüklenir. Bunları düzenleyebilir ya da silebilirsin.
- Senin verilerin `data/rota.json` dosyasında durur. Bu dosya git'e eklenmez, yani kişisel bilgilerin bilgisayarında kalır.
- **Yedek almak:** `data/rota.json` dosyasını kopyala ya da uygulama açıkken `http://127.0.0.1:4321/api/export` adresine git.
- **Sıfırdan başlamak:** Uygulamayı kapat ve `data/rota.json` dosyasını sil.

## Kendine göre ayarlamak

`ayarlar.json` dosyasından:

| Alan | Ne işe yarar |
|---|---|
| `title`, `subtitle` | Uygulamanın başlığı ve alt yazısı |
| `start`, `end` | Zaman çizelgesinin aralığı (`YYYY-AA-GG`). Boş bırakılırsa geçen aydan itibaren 2 yıl gösterilir. |
| `lanes` | Şeritler (kategoriler): `id`, `name`, `hint`, `color` |

Doğrudan bir görünümle açmak için adresin sonuna `#odak`, `#liste` veya `#cizelge` ekleyebilirsin.

## Proje yapısı

```
server.js          yerel sunucu (bağımlılıksız Node.js)
public/index.html  uygulamanın tamamı (HTML, CSS, JavaScript)
ayarlar.json       başlık, şeritler, tarih aralığı
data/ornek.json    ilk açılışta yüklenen örnek kartlar
data/rota.json     senin verilerin (git'e eklenmez)
```

## Yol haritası

- [ ] Telefondan erişim (aynı ağdaki telefondan görüntüleme ve düzenleme)
- [ ] İçe aktarma (yedekten geri yükleme) ekranı
- [ ] Yaklaşan son tarihler için hatırlatma

## Lisans

[MIT](LICENSE) © 2026 Muhammet Emin Genç
