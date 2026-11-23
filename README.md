# Lumière | Güzellik Salonu ve Randevu Yönetimi

Lumière, bir güzellik salonunda randevunun alınmasından ödeme kaydına kadar tüm süreci takip eden bir Spring Boot uygulamasıdır. Müşteri hizmet ve uzman seçerek randevu alır, çalışan kendi takvimini ve işlem notlarını yönetir, yönetici ise randevuları onaylar ve ödemeleri takip eder.

## H2 ile hızlı başlangıç

Projeyi kendi bilgisayarınızda denemek için **JDK 21** yeterlidir. Yerleşik H2 veritabanı ilk açılışta örnek kayıtlarla hazırlanır. İlk derlemede Gradle ve bağımlılıkları indirmek için internet erişimi gerekir.

1. Depoyu klonlayın veya ZIP olarak indirip çıkarın. `build.gradle` dosyasının bulunduğu klasörde bir terminal açın.
2. Windows PowerShell'de aşağıdaki komutu çalıştırın. macOS ve Linux'ta `.\gradlew.bat` yerine `./gradlew` kullanın.

   ```powershell
   .\gradlew.bat bootRun '--args=--spring.profiles.active=demo'
   ```

3. Tarayıcıda [Lumière ana sayfasını](http://127.0.0.1:4173) açın. **Giriş Yap** üzerinden aşağıdaki hesaplardan birini kullanın.

Uygulamayı durdurmak için terminalde `Ctrl+C` tuşlarına basın. Aynı klasörden tekrar başlattığınızda kayıtlarınız `data/lumiere.mv.db` dosyasından yüklenir.

## Demo hesapları

| Rol | E-posta | Bu hesapla deneyebilecekleriniz |
| --- | --- | --- |
| Müşteri | `elif@example.com` | Randevu alma, saat değiştirme, favorilere ekleme ve tamamlanan işlemi değerlendirme |
| Çalışan | `ece@example.com` | Atanan randevuları takvimde görme, işlem notu ve kullanılan ürünleri kaydetme |
| Yönetici | `defne@example.com` | Randevu onaylama, çalışan atama, ödeme ve stok takibi, raporları görüntüleme |

Üç demo hesabının başlangıç şifresi **`Salon2026!`**. Uygulama girişten sonra hesabın rolüne uygun paneli açar. Yeni müşteri **Kayıt Ol** ekranından hesap açabilir. Yeni çalışan için yönetici, **Çalışan Yönetimi** ekranında personeli ekleyip **Hesap Erişimi** üzerinden ilk şifreyi belirler.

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

2. Proje klasöründe `.\gradlew.bat bootRun` çalıştırın. Gradle, Windows kimlik doğrulaması için gereken JDBC dosyasını hazırlar. Uygulama [aynı yerel adreste](http://127.0.0.1:4173) açılır.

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

Proje, `demo14` örneğindeki Gradle ve Spring MVC düzenini kullanır. Java 21 ve Spring Boot 3.5.6 ile geliştirilmiştir. Sayfaları Thymeleaf oluşturur, oturum ve rol denetimini Spring Security yürütür, kayıtları Spring Data JPA yönetir.

| `demo14` örneği | Lumière'da randevu oluştururken |
| --- | --- |
| Thymeleaf formu | [Randevu formu](src/main/resources/templates/customer-booking.html) seçilen hizmeti, uzmanı ve saati gönderir. |
| `BookController` | [CustomerController](src/main/java/com/lumiere/salon/CustomerController.java) formu alır ve doğrular. |
| `BookService` | [SalonService](src/main/java/com/lumiere/salon/SalonService.java) müsaitliği kontrol eder, fiyatı ve süreyi hesaplar. |
| `Book` ve `BookRepository` | [Appointment](src/main/java/com/lumiere/salon/Appointment.java) randevuyu temsil eder. [AppointmentRepository](src/main/java/com/lumiere/salon/AppointmentRepository.java) veritabanı erişimini sağlar. |

Sayfa şablonları [templates](src/main/resources/templates), CSS, JavaScript ve görseller [static](src/main/resources/static), Java testleri ise [src/test](src/test/java/com/lumiere/salon) altında bulunur.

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
