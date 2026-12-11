# Rota

**Öğrenciler için kariyer ve başvuru takip uygulaması.** Yarışmalar, burslar, stajlar, yurt dışı programlar, dil sınavları ve kendi hedeflerin tek ekranda. Kendi bilgisayarında çalışır; verilerin bilgisayarında kalır.

![Yaklaşan görünümü](docs/ekran-yaklasan.png)

## Neler yapabilirsin?

- **Bugün:** Tarihi yaklaşan işler, "Bugünün odağı" kartları ve her işin **sıradaki adımı**. Bir adımı bitirince "Adım bitti" de; adımı olmayan işi "İş bitti" ya da "Başvurdum" ile kapat.
- **Adımlara ay atama:** Bir adımın yanındaki listeden "Şimdi" ya da ileriki bir ay seç. O ay gelene kadar adım Bugün sayfasında görünmez, Yaklaşan sayfasında kendi ayında listelenir. Önceki adımı bitirdiğinde işin son tarihi kendiliğinden sıradaki adımın ayına kayar.
- **Haftalık tekrar:** `"repeat": "haftalik"` olan işler tarihi geçince bir hafta ileri gider ve adımları sıfırlanır.
- **Yaklaşan:** Bütün işler aylara göre; ileriki aylara atanmış adımlar da kendi aylarında.
- **Fırsatlar:** İşler kazanma şansına göre üç sütunda (yüksek, orta, düşük), gerekçesiyle.
- **Hedefler:** Önce yapılması gereken anahtar işler, elde tutulur sonuçlar ve bonuslar.
- **Zaman çizelgesi:** Ay, çeyrek ya da yıl ölçeğinde akış bazlı yol haritası ve kilometre taşları.
- **Öğren:** Konu listesi ve her konu için kendi seviyen (Yeni, Öğreniyorum, Yazabiliyorum, Anlatabiliyorum).
- **Profil:** Üç ayak, ana hedef listesi ve tamamlanan işlerin bıraktığı kanıtlar.
- **Tarih seçimi:** Gün, ay ve yıl ayrı listelerden seçilir; "+1 hafta" ve "+1 ay" düğmeleriyle tek tıkla ertelenir.
- Açık (sıcak beyaz), koyu ve otomatik tema; `Ctrl K` komut menüsü; telefon genişliğinde düzgün görünüm.

![Profil görünümü](docs/ekran-profil.png)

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

Yazı tipleri (Geist) ve Markdown kütüphaneleri internetten yüklenir; internet yoksa sistem yazı tipiyle çalışmaya devam eder.

## Verilerin nerede?

- İlk açılışta `data/ornek.json` içindeki **örnek kartlar** yüklenir. Bunları düzenleyebilir ya da silebilirsin.
- Senin verilerin `data/rota.json` dosyasında durur. Bu dosya git'e eklenmez, yani kişisel bilgilerin bilgisayarında kalır.
- **Yedek almak:** `data/rota.json` dosyasını kopyala ya da uygulama açıkken `http://127.0.0.1:4321/api/export` adresine git.
- **Sıfırdan başlamak:** Uygulamayı kapat ve `data/rota.json` dosyasını sil.
- Eski sürümün veri dosyası ilk açılışta kendiliğinden yeni biçime taşınır; eski hâli `data/rota.v1.bak` olarak kalır.

## Kendine göre ayarlamak

`ayarlar.json` dosyasından (değişiklikten sonra sayfayı yenile):

| Alan | Ne işe yarar |
|---|---|
| `title`, `subtitle` | Uygulamanın başlığı ve alt yazısı |
| `start`, `end` | Zaman çizelgesinin aralığı (`YYYY-AA-GG`). Boş bırakılırsa geçen aydan itibaren 2 yıl gösterilir. |
| `goal` | Ana hedef: `date` (tarih), `label` (adı), `node` (Profil'deki hedef listesinin geldiği işin kimliği) |
| `identity` | Profil sayfasındaki `title` ve `tagline` |
| `program` | Kendi programının kısa özeti (yapay zekâ danışmanına bağlam olarak gider) |
| `milestones` | Zaman çizelgesindeki kilometre taşları: `[["2027-06-30", "Dönem sonu"]]` |
| `lanes` | Alanların adı ve açıklaması (`id` değerleri sabit: `tem`, `gom`, `sib`, `ing`, `yar`, `yay`, `etk`, `yaz`, `yl`, `gel`, `kar`) |
| `topics` | Öğren sayfasının konuları: `[["Grup adı", [["kimlik", "Konu", "İpucu"]]]]` |
| `pillars`, `flagship` | Profil sayfasındaki üç ayak ve ana proje izleri (isteğe bağlı) |

Doğrudan bir görünümle açmak için adresin sonuna `#bugun`, `#yaklasan`, `#firsat`, `#odak`, `#cizelge`, `#ogren` ya da `#profil` ekleyebilirsin.

Yapay zekâ danışmanı (Danışman sekmesi) yalnızca uygulama claude.ai üzerinde çalışırken açılır; yerel sürümde kapalıdır.

## Proje yapısı

```
server.js          yerel sunucu (bağımlılıksız Node.js)
public/index.html  uygulamanın tamamı (HTML, CSS, JavaScript)
public/yerel.js    sayfayı yerel sunucuya bağlayan veri katmanı
ayarlar.json       başlık, alanlar, hedef, konular
data/ornek.json    ilk açılışta yüklenen örnek kartlar
data/rota.json     senin verilerin (git'e eklenmez)
```

## Yol haritası

- [ ] Telefondan erişim (aynı ağdaki telefondan görüntüleme ve düzenleme)
- [ ] İçe aktarma (yedekten geri yükleme) ekranı
- [ ] Yaklaşan son tarihler için hatırlatma

## Lisans

[MIT](LICENSE) © 2026 Muhammet Emin Genç
