# Lumière · Güzellik salonu ve randevu yönetimi

**[Canlı demoyu aç](https://esra03-1.github.io/lumiere-final-springboot/)** · [Demo panellerini seç](https://esra03-1.github.io/lumiere-final-springboot/login.html) · [GitHub deposu](https://github.com/esra03-1/lumiere-final-springboot)

Lumière, müşterilerin bakım randevusu alabildiği, uzmanların günlük programlarını takip ettiği ve salon yöneticisinin ödemelerle stokları izlediği bir Spring Boot uygulamasıdır. Üç panel aynı randevu kaydını kullanır. Yönetici bir randevuyu onayladığında müşteri güncel durumunu, uzman ise kendi takvimindeki saati görür.

[Hızlı başlangıç](#h2-ile-hızlı-başlangıç) · [Demo hesapları](#demo-hesapları) · [Ekran görüntüleri](#ekran-görüntüleri) · [SQL Server](#sql-server-ile-çalıştırma) · [Proje yapısı](#proje-yapısı)

![Lumière ana sayfasında hizmetleri inceleme ve randevu oluşturma seçenekleri](docs/screenshots/ana-sayfa.png)

## Canlı demo

[GitHub Pages demosunda](https://esra03-1.github.io/lumiere-final-springboot/) **Demo panelleri** menüsünden şifresiz rol seçin. Müşteri olarak randevu oluşturun, aynı sekmede **Panel seç** ile yöneticiye geçin ve talebi inceleyin. Çalışan panelinde uzmanın takvimini görebilirsiniz.

Demo yalnızca örnek verilerle çalışır. Kişisel bilgi girmeyin. Değişiklikler aynı gün içinde o sekmede kalır. **Örnek verileri sıfırla** ile başlangıç durumuna dönebilirsiniz. Gerçek randevu, ödeme ve e-posta işlemi yapılmaz.

Spring Boot, oturum denetimi, REST API ve kalıcı veritabanı için aşağıdaki H2 veya SQL Server kurulumunu kullanın. [Yayın iş akışı](.github/workflows/pages.yml) yalnızca demo sayfalarını ve statik dosyaları yayımlar.

## Ekran görüntüleri

Görüntüler uygulamanın H2 demo verileriyle çalışan sürümünden alınmıştır. Görselleri büyütmek için üzerlerine tıklayabilirsiniz.

| Müşteri · Yeni randevu | Çalışan · Haftalık takvim |
| --- | --- |
| [![Hizmet seçimi, süre, fiyat ve randevu özeti](docs/screenshots/randevu.png)](docs/screenshots/randevu.png) | [![Uzmanın gün ve saatlere göre randevuları](docs/screenshots/takvim.png)](docs/screenshots/takvim.png) |
| Müşteri hizmeti ve uzmanı seçer. Uygun saatleri görür, süreyi ve ücreti kontrol ederek talebini gönderir. | Uzman kendisine atanan randevuları gün veya hafta görünümünde inceler. Randevu detayında işlem notlarını ve kullandığı ürünleri kaydeder. |

| Yönetici · Salon özeti | Yönetici · Raporlar |
| --- | --- |
| [![Günlük randevular, bekleyen onaylar ve kritik stoklar](docs/screenshots/yonetim.png)](docs/screenshots/yonetim.png) | [![Tarih aralığına göre gelirler, iptal oranı ve hizmet dağılımı](docs/screenshots/raporlar.png)](docs/screenshots/raporlar.png) |
| Yönetici onay bekleyen randevuları, kritik stokları ve bekleyen ödemeleri görür. Gerekirse randevuya başka bir uzman atar. | Yönetici tarih aralığını seçerek geliri, iptal oranını ve hizmet dağılımını inceler. Verileri CSV olarak indirebilir. |

## H2 ile hızlı başlangıç

**JDK 21** kurulu olmalıdır. Gradle Wrapper depoya dahildir. İlk çalıştırmada bağımlılıkları indirmek için internet bağlantısı gerekir.

```sh
git clone https://github.com/esra03-1/lumiere-final-springboot.git
cd lumiere-final-springboot
```

Windows PowerShell

```powershell
.\gradlew.bat bootRun '--args=--spring.profiles.active=demo'
```

macOS ve Linux

```sh
./gradlew bootRun --args='--spring.profiles.active=demo'
```

[Yerel uygulamayı açın](http://127.0.0.1:8080) ve **Giriş Yap** seçeneğinden bir demo hesabıyla oturum açın. Sunucuyu durdurmak için **Ctrl+C** kullanın. H2, değişiklikleri `data/lumiere.mv.db` dosyasında saklar.

## Demo hesapları

| Rol | E-posta | Bu hesapla deneyebilecekleriniz |
| --- | --- | --- |
| Müşteri | `elif@example.com` | Randevu alma, saat değiştirme, favorilere ekleme ve tamamlanan işlemi değerlendirme |
| Çalışan | `ece@example.com` | Atanan randevuları takvimde görme, işlem notu ve kullanılan ürünleri kaydetme |
| Yönetici | `defne@example.com` | Randevu onaylama, çalışan atama, ödeme ve stok takibi, raporları görüntüleme |

Üç demo hesabının başlangıç şifresi **`Salon2026!`**. Uygulama girişten sonra hesabın rolüne uygun paneli açar. Yeni müşteri **Kayıt Ol** ekranından hesap açabilir. Yeni çalışan için yönetici, **Çalışan Yönetimi** ekranında personeli ekleyip **Hesap Erişimi** üzerinden ilk şifreyi belirler.

> **Kurulum notu** — Örnek hesaplar ilk kurulumda oluşturulur. Gerçek verilerle çalışmadan önce başlangıç parolasını `SALON_INITIAL_PASSWORD` ortam değişkeniyle belirleyin. Mevcut hesapların parolalarını hesap ayarlarından değiştirin.

## Bir randevuyu baştan sona deneyin

1. **Müşteri** hesabıyla bir hizmet, uzman ve uygun saat seçip randevuyu kaydedin. Randevu listenizde **Onay Bekliyor** durumunu göreceksiniz.
2. **Yönetici** hesabıyla aynı randevuyu açın, uygun çalışanı atayın ve randevuyu onaylayın.
3. **Atanan çalışan** hesabıyla takvimden randevuyu açın. İşlem notunu ve kullanılan ürünleri kaydedip **İşlemi Tamamla** seçeneğine basın.
4. **Yönetici** hesabıyla randevuyu **Tamamlandı** olarak işaretleyin. **Ödemeler** ekranında bu randevu için oluşan kayda, salonda alınan ödemenin yöntemini ve tarihini girin.
5. **Müşteri** hesabına dönüp randevu geçmişinden tamamlanan işlemi değerlendirin.

## SQL Server ile çalıştırma

Uygulamanın varsayılan profili `sqlserver` olup Windows kimlik doğrulamasıyla `localhost:1433` üzerindeki `LumiereSalon` veritabanına bağlanır. H2 ve SQL Server kendi kayıtlarını ayrı tutar.

1. Windows'ta **JDK 21 x64** kullanın ve SQL Server hizmetini başlatın. Varsayılan `MSSQLSERVER` örneği ve `sqlcmd` kuruluysa aşağıdaki komut `LumiereSalon` veritabanını hazırlar.

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\tools\Setup-SqlServer.ps1
   ```

   Betik TCP'nin kapalı olduğunu bildirirse, diğer SQL istemcilerini kapatıp aynı komutu yönetici PowerShell oturumunda `-EnableLocalTcp` ekleyerek çalıştırın. Bu seçenek mevcut TCP ayarlarını yedekler, yerel erişimi açar ve SQL Server hizmetini yeniden başlatır.

2. Proje klasöründe `.\gradlew.bat bootRun` çalıştırın. Gradle, Windows kimlik doğrulaması için gereken JDBC dosyasını hazırlar. Uygulama [aynı yerel adreste](http://127.0.0.1:8080) açılır.

<details>
<summary>Farklı bir SQL Server veya SQL kullanıcı hesabı kullanıyorsanız</summary>

Hedef sunucuda veritabanını oluşturun ve uygulama kullanıcısına tablo oluşturma, okuma ve yazma yetkisi verin. PowerShell'de aşağıdaki örnek değerleri kendi bağlantı bilgilerinizle değiştirip uygulamayı aynı terminalden başlatın.

```powershell
$env:SALON_DB_URL='jdbc:sqlserver://sunucu:1433;databaseName=LumiereSalon;encrypt=true'
$env:SALON_DB_USERNAME='kullanici'
$env:SALON_DB_PASSWORD='parola'
.\gradlew.bat bootRun
```

</details>

## Proje yapısı

| Katman | Kullanılan teknoloji | Uygulamadaki görevi |
| --- | --- | --- |
| Sunucu | Java 21, Spring Boot 3.5.6, Gradle 8.14.3 | Uygulamayı derler ve çalıştırır. |
| Arayüz | Spring MVC, Thymeleaf, Bootstrap, JavaScript, Chart.js | Formları, takvimi ve rapor grafiklerini gösterir. |
| Veri | Spring Data JPA, Hibernate, SQL Server, H2 | Randevu, hizmet, müşteri ve ödeme kayıtlarını saklar. |
| Erişim | Spring Security, Bean Validation | Panel yetkilerini ve form verilerini denetler. |

Java sınıfları [com.example.demo](src/main/java/com/example/demo) paketindedir. [SalonApplication](src/main/java/com/example/demo/SalonApplication.java) uygulamayı başlatır ve `RestTemplate` nesnesini tanımlar. Veritabanı profilleri [application.properties](src/main/resources/application.properties) dosyasında yer alır. Varsayılan portu değiştirmek için `PORT` ortam değişkenini kullanın.

Müşteri [randevu formunu](src/main/resources/templates/customer-booking.html) gönderdiğinde [CustomerController](src/main/java/com/example/demo/CustomerController.java) formu alır ve doğrular. [SalonService](src/main/java/com/example/demo/SalonService.java) seçilen saatin müsaitliğini kontrol eder, fiyatı ve süreyi hesaplar. [Appointment](src/main/java/com/example/demo/Appointment.java) randevuyu temsil eder ve [AppointmentRepository](src/main/java/com/example/demo/AppointmentRepository.java) üzerinden kaydedilir.

Sayfa şablonları [templates](src/main/resources/templates), CSS, JavaScript ve görseller [static](src/main/resources/static), Java testleri ise [src/test](src/test/java/com/example/demo) altında bulunur.

### Yönetici randevu ekranı

Yönetici panelinde **Randevular → Liste görünümü** yolunu izleyin. [Yerel liste](http://127.0.0.1:8080/admin/randevular) sayfasında müşteri, uzman, hizmet, saat, ücret ve durum görünür. Yeni randevu oluşturabilir, kayıtları düzenleyebilir veya silebilirsiniz. Ödeme ve değerlendirme geçmişi bulunan randevular korunur.

[AppointmentController](src/main/java/com/example/demo/AppointmentController.java) liste ve formları, [AppointmentRestController](src/main/java/com/example/demo/AppointmentRestController.java) JSON isteklerini karşılar. İkisi de [AppointmentService](src/main/java/com/example/demo/AppointmentService.java) üzerinden aynı salon kurallarını uygular.

<details>
<summary>Randevu API’si ve örnek sorgular</summary>

Yönetici oturumu gerekir. `/api/admin/appointments` üzerinde GET listeyi getirir, POST randevu ekler. `/{id}` ile GET, PUT ve DELETE kullanılabilir. Müşteri ve tarih sorguları için aynı adrese `/find/customer/M001` veya `/find/date-after/2026-12-01` ekleyin. Tarih sorgusu belirtilen günden sonraki kayıtları getirir.

POST ve PUT gövdesinde `revision`, `customerId`, `employeeId`, `serviceId`, `date` (yyyy-MM-dd), `time` (HH:mm), `status` ve isteğe bağlı `note` alanları bulunur. Güncel `revision` değerini GET `/api/state` yanıtından alın. DELETE isteğinde bu değeri sorgu parametresi olarak verin. Yazma isteklerinde sayfanın CSRF belirtecini `X-CSRF-TOKEN` başlığına ekleyin.

`/api/admin/template/appointments` aynı listeleme ve ekleme işlemlerini yerel REST servisine `RestTemplate` ile iletir. GET veri oluşturmaz.

Lumière, Java 21 ve Spring Boot 3.5.6 ile geliştirilmiştir. Sayfaları Thymeleaf oluşturur, oturum ve rol denetimini Spring Security yürütür, kayıtları Spring Data JPA yönetir.

</details>

## Test ve derleme

Komutları proje kökünde çalıştırın. IntelliJ IDEA kullanıyorsanız bu klasörü Gradle projesi olarak açıp **Gradle JVM** için **JDK 21** seçin.

| İşlem | Windows PowerShell komutu |
| --- | --- |
| Java testlerini çalıştırma | `.\gradlew.bat test` |
| JavaScript, demo verileri ve sayfa bağlantılarını kontrol etme | `npm.cmd run check` (Node.js 22 veya üzeri) |
| Çalıştırılabilir JAR ve Windows SQL Server bağlantı dosyasını hazırlama | `.\gradlew.bat bootJar prepareSqlServerAuth` |

Derleme çıktısı `build/libs/lumiere-salon-1.0.0.jar` dosyasıdır. Derlemeden sonra Node.js kurulu Windows bilgisayarlarda **FINAL-YEREL-H2.cmd** ile H2 profilini, **FINAL-BASLAT.cmd** ile SQL Server profilini açabilirsiniz.

## Şifre sıfırlama ve e-posta

Yerel demoda **Şifremi Unuttum** ekranından istek gönderdiğinizde e-posta içeriği `data/mail-outbox/` klasörüne yazılır. En yeni `.txt` dosyasındaki bağlantıyı açarak şifrenizi yenileyebilirsiniz. Bağlantı tek kullanımlıktır ve 30 dakika geçerlidir. Yöneticinin gönderdiği randevu hatırlatmaları da aynı klasöre kaydedilir.

<details>
<summary>SMTP üzerinden e-posta gönderimini açma</summary>

Aşağıdaki örnek ayarları e-posta sağlayıcınıza göre doldurun ve uygulamayı aynı terminalden yeniden başlatın.

```powershell
$env:SALON_MAIL_ENABLED='true'
$env:SALON_MAIL_FROM='salon@example.com'
$env:SPRING_MAIL_HOST='smtp.example.com'
$env:SPRING_MAIL_PORT='587'
$env:SPRING_MAIL_USERNAME='kullanici'
$env:SPRING_MAIL_PASSWORD='uygulama-parolasi'
$env:SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH='true'
$env:SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE='true'
```

Şifre sıfırlama bağlantılarında kullanılan adresi `SALON_PUBLIC_URL` ile belirleyebilirsiniz.

</details>

## Katkıda bulunanlar

[Esra (@esra03-1)](https://github.com/esra03-1) · Proje geliştirme, arayüz tasarımı ve dokümantasyon.
