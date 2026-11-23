package com.lumiere.salon;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AccountService {
    private final UserAccountRepository accounts;
    private final ProfileRepository profiles;
    private final CustomerRepository customers;
    private final EmployeeRepository employees;
    private final SalonSettingsRepository settings;
    private final PasswordResetRepository resets;
    private final PasswordEncoder encoder;
    private final CurrentActor actor;
    private final MailDeliveryService mail;
    private final String publicUrl;
    public AccountService(UserAccountRepository accounts, ProfileRepository profiles, CustomerRepository customers,
            EmployeeRepository employees, SalonSettingsRepository settings, PasswordResetRepository resets,
            PasswordEncoder encoder, CurrentActor actor, MailDeliveryService mail,
            @Value("${salon.public-url}") String publicUrl) {
        this.accounts = accounts; this.profiles = profiles; this.customers = customers; this.employees = employees;
        this.settings = settings; this.resets = resets; this.encoder = encoder; this.actor = actor; this.mail = mail; this.publicUrl = publicUrl;
    }

    @Transactional
    public void register(RegistrationRequest form) {
        SalonSettings lock = settings.lockSettings();
        String email = normalize(form.email());
        if (accounts.findByEmailIgnoreCase(email).isPresent() || customers.findAll().stream().anyMatch(c -> normalize(c.getEmail()).equals(email))
                || employees.findAll().stream().anyMatch(e -> normalize(e.getEmail()).equals(email)))
            throw new DomainException("Bu e-posta adresi kayıtlı. Giriş yapın veya salonla iletişime geçin.");
        validPassword(form.password());
        Customer customer = new Customer(); customer.setId("M-" + UUID.randomUUID());
        customer.setName(form.firstName().trim() + " " + form.lastName().trim()); customer.setEmail(email);
        customer.setPhone(form.phone().trim()); customer.setJoined(SalonService.today().toString()); customer.setStatus("Aktif"); customers.saveAndFlush(customer);
        create("customer", customer.getId(), email, form.password(), profile(form.firstName().trim(), form.lastName().trim(), email, customer.getPhone()));
        advance(lock);
    }

    @Transactional
    public void provision(String role, String personId, String password) {
        if (!actor.require().getRole().equals("admin")) throw new DomainException("Bu işlem için yönetici yetkisi gerekir.", HttpStatus.FORBIDDEN);
        SalonSettings lock = settings.lockSettings(); validPassword(password);
        String name, email, phone;
        if (role.equals("customer")) {
            Customer person = customers.findById(personId).orElseThrow(() -> new DomainException("Müşteri bulunamadı."));
            name = person.getName(); email = person.getEmail(); phone = person.getPhone();
        } else if (role.equals("employee")) {
            Employee person = employees.findById(personId).orElseThrow(() -> new DomainException("Çalışan bulunamadı."));
            name = person.getName(); email = person.getEmail(); phone = person.getPhone();
        } else throw new DomainException("Yalnızca müşteri veya çalışan hesabı oluşturulabilir.");
        Optional<UserAccount> existing = accounts.findByRoleAndPersonId(role, personId);
        if (existing.isPresent()) {
            UserAccount account = existing.get(); account.setPasswordHash(encoder.encode(password));
            account.setSecurityVersion(account.getSecurityVersion() + 1); account.setEnabled(true); accounts.save(account); invalidateResets(account.getId());
        } else create(role, personId, email, password, fromName(name, email, phone));
        advance(lock);
    }

    @Transactional
    public void changePassword(String oldPassword, String password, String repeat) {
        SalonSettings lock = settings.lockSettings(); UserAccount account = actor.require();
        if (oldPassword == null || !encoder.matches(oldPassword, account.getPasswordHash())) throw new DomainException("Mevcut şifre hatalı.");
        if (!Objects.equals(password, repeat)) throw new DomainException("Yeni şifreler eşleşmiyor.");
        replacePassword(account, password); advance(lock);
    }

    @Transactional
    public void recover(String email) {
        settings.lockSettings();
        Optional<UserAccount> found = accounts.findByEmailIgnoreCase(normalize(email));
        if (found.isEmpty() || !found.get().isEnabled()) return;
        UserAccount account = found.get();
        List<PasswordReset> old = resets.findByAccountId(account.getId());
        if (old.stream().anyMatch(r -> r.getExpiresAt().isAfter(Instant.now().plusSeconds(29 * 60)))) return;
        old.forEach(r -> r.setUsed(true)); resets.saveAll(old);
        byte[] bytes = new byte[32]; new SecureRandom().nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        PasswordReset reset = new PasswordReset(); reset.setId(hash(token)); reset.setAccountId(account.getId());
        reset.setExpiresAt(Instant.now().plusSeconds(30 * 60)); resets.save(reset);
        mail.deliver(account.getEmail(), "Lumière şifre yenileme", "Şifrenizi yenilemek için 30 dakika içinde bağlantıyı açın:\n"
                + publicUrl.replaceAll("/+$", "") + "/reset-password?token=" + token + "\n\nBu talebi siz oluşturmadıysanız bağlantıyı kullanmayın.");
    }

    @Transactional
    public void resetPassword(String token, String password, String repeat) {
        SalonSettings lock = settings.lockSettings();
        if (token == null || !token.matches("[A-Za-z0-9_-]{43}")) throw new DomainException("Şifre yenileme bağlantısı geçersiz veya süresi dolmuş.");
        PasswordReset reset = resets.findById(hash(token)).orElseThrow(() -> new DomainException("Şifre yenileme bağlantısı geçersiz veya süresi dolmuş."));
        if (reset.isUsed() || !reset.getExpiresAt().isAfter(Instant.now())) throw new DomainException("Şifre yenileme bağlantısı geçersiz veya süresi dolmuş.");
        if (!Objects.equals(password, repeat)) throw new DomainException("Şifreler eşleşmiyor.");
        UserAccount account = accounts.findById(reset.getAccountId()).orElseThrow(() -> new DomainException("Hesap bulunamadı."));
        replacePassword(account, password); advance(lock);
    }

    @Transactional
    public void uploadPhoto(byte[] bytes) {
        if (bytes.length == 0 || bytes.length > 2 * 1024 * 1024) throw new DomainException("Fotoğraf en fazla 2 MB olabilir.");
        byte[] png;
        try (var stream = ImageIO.createImageInputStream(new ByteArrayInputStream(bytes))) {
            var readers = ImageIO.getImageReaders(stream);
            if (!readers.hasNext()) throw new DomainException("Geçerli bir JPG veya PNG fotoğrafı seçin.");
            var reader = readers.next();
            try {
                if (!Set.of("png", "jpeg", "jpg").contains(reader.getFormatName().toLowerCase(Locale.ROOT))) throw new DomainException("Yalnızca JPG veya PNG fotoğrafı yüklenebilir.");
                reader.setInput(stream); int width = reader.getWidth(0), height = reader.getHeight(0);
                if (width < 1 || height < 1 || width > 4096 || height > 4096) throw new DomainException("Fotoğraf en fazla 4096 × 4096 piksel olabilir.");
                var image = reader.read(0); var output = new ByteArrayOutputStream(); ImageIO.write(image, "png", output); png = output.toByteArray();
                if (png.length > 2 * 1024 * 1024) throw new DomainException("Fotoğrafın işlenmiş boyutu 2 MB sınırını aşıyor.");
            } finally { reader.dispose(); }
        } catch (IOException e) { throw new DomainException("Fotoğraf okunamadı."); }
        SalonSettings lock = settings.lockSettings(); UserAccount account = actor.require();
        Profile profile = profiles.findById(account.getId()).orElseThrow(); profile.setPhoto(png); profiles.saveAndFlush(profile);
        if (account.getRole().equals("employee")) employees.findById(account.getPersonId()).ifPresent(person -> { person.setImage(profile.getImage()); employees.save(person); });
        advance(lock);
    }

    @Transactional(readOnly = true)
    public byte[] photo(String accountId) {
        UserAccount owner = accounts.findById(accountId).orElseThrow(() -> new DomainException("Fotoğraf bulunamadı.", HttpStatus.NOT_FOUND));
        UserAccount viewer = actor.optional();
        if (!(owner.getRole().equals("employee") && actor.active(owner)) &&
                (viewer == null || (!viewer.getRole().equals("admin") && !viewer.getId().equals(accountId))))
            throw new DomainException("Fotoğraf bulunamadı.", HttpStatus.NOT_FOUND);
        byte[] bytes = profiles.findById(accountId).map(Profile::getPhoto).orElse(null);
        if (bytes == null) throw new DomainException("Fotoğraf bulunamadı.", HttpStatus.NOT_FOUND);
        return bytes;
    }

    UserAccount create(String role, String personId, String email, String password, Profile profile) {
        validPassword(password); email = normalize(email);
        if (accounts.findByEmailIgnoreCase(email).isPresent()) throw new DomainException("Bu e-posta başka bir hesapta kullanılıyor.");
        UserAccount account = new UserAccount(); account.setId("ACC-" + UUID.randomUUID()); account.setRole(role); account.setPersonId(personId);
        account.setEmail(email); account.setPasswordHash(encoder.encode(password)); accounts.saveAndFlush(account);
        profile.setId(account.getId()); profiles.save(profile); return account;
    }
    Profile fromName(String name, String email, String phone) {
        String[] parts = name.trim().split("\\s+", 2);
        return profile(parts[0], parts.length > 1 ? parts[1] : "", normalize(email), phone);
    }
    Profile profile(String first, String last, String email, String phone) {
        Profile profile = new Profile(); profile.setFirstName(first); profile.setLastName(last); profile.setEmail(email);
        profile.setPhone(phone); profile.setSms(true); profile.setEmailNotice(true); return profile;
    }
    private void replacePassword(UserAccount account, String password) {
        validPassword(password); account.setPasswordHash(encoder.encode(password)); account.setSecurityVersion(account.getSecurityVersion() + 1);
        accounts.save(account); invalidateResets(account.getId());
    }
    private void invalidateResets(String accountId) { var tokens = resets.findByAccountId(accountId); tokens.forEach(token -> token.setUsed(true)); resets.saveAll(tokens); }
    private void advance(SalonSettings config) { config.setRevision(config.getRevision() + 1); settings.saveAndFlush(config); }
    static String normalize(String email) { return email.trim().toLowerCase(Locale.ROOT); }
    private void validPassword(String value) {
        if (value == null || value.length() < 8 || value.getBytes(StandardCharsets.UTF_8).length > 72) throw new DomainException("Şifre en az 8 karakter, UTF-8 olarak en fazla 72 bayt olmalı.");
    }
    private String hash(String token) {
        try { return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8))); }
        catch (NoSuchAlgorithmException e) { throw new IllegalStateException(e); }
    }
}
