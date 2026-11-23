# Final projesini çalıştırma ve sunma

## Bu bilgisayarda

GitHub deposunu klonladıktan veya ZIP dosyasını çıkardıktan sonra IntelliJ IDEA'da projenin kökündeki **build.gradle** dosyasını açın. Gradle JVM olarak **JDK 21** seçin. SQL Server bağlantısı hazır olduğunda Gradle panelinden **bootRun** görevini çalıştırın. Terminalde proje klasöründen `.\gradlew.bat bootRun` komutunu da kullanabilirsiniz.

JAR ile çalıştırmak için önce proje kökünde `.\gradlew.bat bootJar prepareSqlServerAuth` komutunu çalıştırın. Ardından Node.js kuruluysa **FINAL-BASLAT.cmd** dosyasını açın veya `npm run start:final` çalıştırın. Adres **http://127.0.0.1:4173**. Durdurmak için sunucu terminalinde Ctrl+C kullanın.

Finalin varsayılan veritabanı Windows kimlik doğrulamasıyla **SQL Server / LumiereSalon**'dur. SQL Server hizmeti açık olmalıdır. Hazır JAR `build/libs/` altında bulunur. Windows başlatıcısı Node ile JAR'ı açar ve JDBC DLL'ini `build/native/` altında bulur. Gradle ile başlatmak için JDK 21 yeterlidir.

İlk hesaplar:

| Rol | E-posta | İlk şifre |
| --- | --- | --- |
| Müşteri | elif@example.com | Salon2026! |
| Çalışan | ece@example.com | Salon2026! |
| Yönetici | defne@example.com | Salon2026! |

Başlangıç verilerinde diğer müşteri ve çalışan hesapları da bulunur. Yeni müşteri `/register` ile kaydolur. Yeni çalışan için yönetici önce Çalışan Yönetimi'nden personeli ekler; sonra satırındaki **anahtar simgesi → Hesap Erişimi** ile ilk şifreyi verir. Bu ekran mevcut müşteri/çalışan şifresini de yenileyebilir. Pasif kayıt giriş yapamaz. Girişte rol seçilmez; sistem hesabın rolünü veritabanından alır.

## Hocaya gösterim sırası

1. Genel sayfa, hizmetler, uzmanlar ve giriş/kayıt ekranını gösterin. Yeni bir müşteri oluşturup giriş yapın; hesabın kendi boş randevu listesi açılır.
2. Hizmet → uzman → uygun tarih/saat → not/kampanya → onay ile randevu oluşturun. Cilt Bakımı için geçerli tarihte `ISILTI15`, 1500 TL tutarı 1275 TL yapar. Yeni randevu **Onay Bekliyor** olarak kaydolur.
3. Yöneticiyle giriş yapın; randevuyu açın, uygun çalışanı atayın ve onaylayın. Diğer tarayıcı/pencere eski revision uyarısı alırsa güncel veriyi yükleyip işlemi tekrar uygulayın.
4. Atanan çalışanla giriş yapın; takvim ve randevu detayından işlem notunu/kullanılan ürünleri kaydedin, **İşlemi Tamamla** seçin. Çalışan yalnızca kendine atanmış kayıtları yönetebilir.
5. Yöneticiyle randevuyu **Tamamlandı** yapın. Ödemeler ekranında oluşan tek kaydı Nakit/Ödendi ve tarih ile güncelleyin. Bu, salonda alınan ödemenin kayıt işlemidir.
6. Müşteriyle geçmişten değerlendirme ekleyin. Favori, profil ve fotoğrafı değiştirip sayfayı yenileyin. Kayıtların kaldığını gösterin.
7. Yöneticiyle müşteri/çalışan/hizmet/ürün/kampanya yönetimini, stok eklemeyi, grafik/rapor/CSV'yi ve salon ayarlarını gösterin.
8. Sunucuyu kapatıp yeniden açın. Randevu ve diğer kayıtların SQL Server'da kaldığını gösterin. Veritabanının elle sıfırlanması gerekmez.

Randevu oluşturma ve saat değiştirme sunucunun tüm doluluk bilgisini kullanır. Başka müşterilerin kimlikleri müşteriye gönderilmez. Pazar/geçmiş tarih/kapalı saat, çakışma, pasif kişi/hizmet ve uygunsuz çalışan Java servisinde reddedilir. Fiyat ve süre tarayıcıdan gelen değere güvenilmeden hesaplanır. Ödeme geçmişi olan kayıtlar korunur.

## Şifre ve bildirim gösterimi

Profilde mevcut şifre doğrulanarak yeni şifre kaydedilir ve yeniden giriş istenir. Girişte **Beni Hatırla** gerçek süreli çerez oluşturur. Çıkış oturumu ve hatırlama çerezini temizler. Şifre değişikliği veya yönetici sıfırlaması eski oturumları geçersiz kılar.

**Şifremi Unuttum** e-posta adresine 30 dakika geçerli, tek kullanımlık bağlantı hazırlar. Varsayılan ders/sunum ayarında e-posta içeriği sunucunun özel **data/mail-outbox/** klasöründe `.txt` dosyasıdır. Dosyadaki bağlantıyı tarayıcıda açıp yeni şifreyi belirleyin. Bağlantının kendisi veritabanında açık halde tutulmaz; özeti saklanır. Bu klasör HTTP ile yayınlanmaz ve teslim ZIP'ine eklenmez.

Yönetici randevu düzenleme ekranında **E-posta hatırlatması gönder / gönderildi** seçeneğini işaretleyip kaydederse hatırlatma aynı teslim mekanizmasıyla oluşturulur. Müşterinin e-posta bildirim tercihi kapalıysa gönderim reddedilir. Tamamlanan/iptal/geçmiş randevu için yeni hatırlatma gönderilmez.

Gerçek e-posta için ortam değişkenleri ayarlanır:

```powershell
$env:SALON_MAIL_ENABLED='true'
$env:SALON_MAIL_FROM='salon@kendi-alaniniz.com'
$env:SPRING_MAIL_HOST='smtp.kendi-saglayiciniz.com'
$env:SPRING_MAIL_PORT='587'
$env:SPRING_MAIL_USERNAME='kendi-hesabiniz'
$env:SPRING_MAIL_PASSWORD='kendi-uygulama-sifreniz'
$env:SPRING_MAIL_PROPERTIES_MAIL_SMTP_AUTH='true'
$env:SPRING_MAIL_PROPERTIES_MAIL_SMTP_STARTTLS_ENABLE='true'
```

SMS/telefon seçenekleri iletişim tercihidir; SMS sağlayıcısı bağlı değildir. Ödeme ekranı çevrimiçi kart çekmez. Sosyal medya ve başlangıç salon bilgileri temsili ders verileridir. Bu kapsamlar uygulama çalışıyormuş gibi taklit edilmez.

## Başka bilgisayar ve SQL Server kurulumu

SQL Server profili için Java 21 x64 ve SQL Server gerekir. Hazır teslim JAR'ı bağımlılıklarını içerir. Windows tümleşik giriş için Microsoft JDBC DLL'i `build/native/` içinde bulunur. Kaynaktan derlerken `prepareSqlServerAuth` görevi bu dosyayı hazırlar.

Varsayılan yerel MSSQLSERVER örneğinde SQL komut satırı aracı `sqlcmd` kuruluysa:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tools/Setup-SqlServer.ps1
```

TCP kapalıysa **Windows yönetici terminalinde** aynı komuta `-EnableLocalTcp` eklenir. Betik eski TCP ayarını `.tools/sqlserver-tcp-before-*.reg` olarak yedekler, yalnızca 127.0.0.1 ve ::1 erişimini açar, hizmeti bir kez yeniden başlatır ve yalnızca yoksa `LumiereSalon` veritabanını oluşturur. Diğer SQL istemcileri açıkken yeniden başlatma yapmaz. Mevcut veritabanlarını silmez. Bu bilgisayarda bu yerel kurulum uygulanmış ve Microsoft JDBC bağlantısı doğrulanmıştır.

Farklı SQL örneği veya SQL kullanıcı adıyla bağlantı için:

```powershell
$env:SALON_DB_URL='jdbc:sqlserver://sunucu:1433;databaseName=LumiereSalon;encrypt=true;trustServerCertificate=true'
$env:SALON_DB_USERNAME='kendi-sql-kullaniciniz'
$env:SALON_DB_PASSWORD='kendi-sql-parolaniz'
npm run start:final
```

Windows tümleşik varsayılan adresinde `integratedSecurity=true;authenticationScheme=NativeAuthentication` bulunur; SQL şifreli bağlantıda bunlar yazılmaz. Veritabanı önceden bulunmalıdır; JPA uygulama tablolarını ve ilişkilerini oluşturur. Kullanıcıya bu veritabanında uygun tablo/veri yetkisi verilmelidir. Hocanın örneğindeki bağlantı parolası kopyalanmamıştır.

SQL Server olmayan bilgisayarda `FINAL-YEREL-H2.cmd` ile ek yerel seçenek kullanılabilir. Bu da aynı frontend/backend'i ve gerçek hesapları çalıştırır; veriyi **data/lumiere.mv.db** içinde tutar. SQL ve H2 kayıtları ayrı veritabanlarıdır. Sunumda hangi profilin kullanıldığı açıkça belirtilmelidir.

## Kaynakları değiştirmek ve derlemek

```powershell
npm run check
npm run check:spring
npm run build
npm run start:final
```

Node olmadan JAVA_HOME ayarlı terminalde `gradlew.bat test bootJar prepareSqlServerAuth` kullanılabilir. Hazır kaynak JAR'ını doğrudan açmak için:

```powershell
java -Djava.library.path=build/native -jar build/libs/lumiere-salon-1.0.0.jar
```

Sunucunun adresi 127.0.0.1'dir. PORT ile port değiştirilebilir. Ayrı alan adında şifre yenileme için SALON_PUBLIC_URL ayarlanır.

## Hocanın örneğiyle eşleşme

| Örnek proje | Salon projesi |
| --- | --- |
| `BookController`, görünüm adı ve form POST | Public/Customer/Employee/AdminController ve Thymeleaf görünümleri. Müşteri randevu oluşturma ve saat değiştirme POST istekleri `CustomerController` içindeki formlara bağlanır. |
| `BookService` | SalonService, AccountService ve iş kuralları |
| `BookRepository extends JpaRepository` | Her salon entity'si için ayrı repository |
| `Book @Entity` | Customer, Employee, Treatment, Appointment, Payment ve diğer entity'ler |
| Thymeleaf / templates / statik dosyalar | Model bootstrap, th:action/th:field/th:replace, templates ve static |
| SQL Server JDBC / Hibernate | Varsayılan sqlserver profili ve gerçek ilişkisel tablolar |
| Gradle / Java 21 / Boot 3.5.6 | Aynı sürüm ve Wrapper yapısı |

Randevu oluşturmayı sunumda göstermek için `src/main/resources/templates/customer-booking.html` içindeki `th:action` ve `th:field` alanlarından başlayın. Java sınıflarını örnekteki gibi tek pakette, `src/main/java/com/lumiere/salon/` altında bulabilirsiniz. `CustomerController` formu `@ModelAttribute` ve `@Valid` ile alır. `SalonService` fiyatı, müsaitliği ve kayıt yetkisini kontrol eder. Kayıt, `AppointmentRepository` üzerinden veritabanına yazılır. JavaScript seçim adımlarını ve müsait saat listesini yönetir. Diğer panel işlemleri REST uçlarını kullanır.

Belgelerde salon projesine özel ayrı rubrik bulunmadığından, hocanın tüm değerlendirme maddelerinin kesin karşılandığı iddiası yerine bu örnek yapı ve mevcut işlevler esas alınmıştır.
