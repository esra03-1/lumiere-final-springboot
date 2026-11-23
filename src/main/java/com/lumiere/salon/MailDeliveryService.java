package com.lumiere.salon;

import java.io.IOException;
import java.nio.file.*;
import java.time.Instant;
import java.util.UUID;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class MailDeliveryService {
    private final ObjectProvider<JavaMailSender> senders;
    private final boolean enabled;
    private final Path outbox;
    private final String from;
    public MailDeliveryService(ObjectProvider<JavaMailSender> senders,
            @Value("${salon.mail.enabled:false}") boolean enabled,
            @Value("${salon.mail.outbox:./data/mail-outbox}") String outbox,
            @Value("${salon.mail.from:salon@localhost}") String from) {
        this.senders = senders; this.enabled = enabled; this.outbox = Path.of(outbox); this.from = from;
    }
    public void deliver(String to, String subject, String body) {
        if (enabled) {
            JavaMailSender sender = senders.getIfAvailable();
            if (sender == null) throw new DomainException("E-posta gönderim ayarları tamamlanmamış.");
            SimpleMailMessage mail = new SimpleMailMessage(); mail.setFrom(from); mail.setTo(to); mail.setSubject(subject); mail.setText(body);
            try { sender.send(mail); }
            catch (org.springframework.mail.MailException error) { throw new DomainException("E-posta sunucusuna teslim edilemedi. Bağlantı ayarlarını kontrol edin."); }
            return;
        }
        try {
            Files.createDirectories(outbox);
            Files.writeString(outbox.resolve(Instant.now().toEpochMilli() + "-" + UUID.randomUUID() + ".txt"),
                    "To: " + to + "\nSubject: " + subject + "\n\n" + body, StandardOpenOption.CREATE_NEW);
        } catch (IOException e) { throw new DomainException("E-posta teslim kaydı oluşturulamadı."); }
    }
}
