package com.lumiere.salon;

import com.fasterxml.jackson.databind.node.ObjectNode;
import jakarta.servlet.http.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.Map;
import org.springframework.http.*;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
public class AccountController {
    private final AccountService accounts;
    private final SalonService salon;
    public AccountController(AccountService accounts, SalonService salon) { this.accounts = accounts; this.salon = salon; }
    @PostMapping("/api/auth/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Map<String, String> register(@Valid @RequestBody RegistrationRequest request) {
        accounts.register(request); return Map.of("redirect", "/login?registered");
    }
    public record PasswordRequest(@NotBlank String oldPassword, @NotNull @Size(min = 8, max = 72) String password, @NotNull String repeatPassword) {}
    @PostMapping("/api/account/password")
    public Map<String, String> password(@Valid @RequestBody PasswordRequest form, HttpServletRequest request, HttpServletResponse response) {
        accounts.changePassword(form.oldPassword(), form.password(), form.repeatPassword());
        new SecurityContextLogoutHandler().logout(request, response, SecurityContextHolder.getContext().getAuthentication());
        Cookie remember = new Cookie("remember-me", ""); remember.setPath(request.getContextPath().isEmpty() ? "/" : request.getContextPath()); remember.setMaxAge(0); remember.setHttpOnly(true); response.addCookie(remember);
        return Map.of("redirect", request.getContextPath() + "/login?passwordChanged");
    }
    public record RecoveryRequest(@NotBlank @Email @Size(max = 180) String email) {}
    @PostMapping("/api/auth/recovery")
    public Map<String, String> recovery(@Valid @RequestBody RecoveryRequest form) {
        accounts.recover(form.email()); return Map.of("message", "Adres kayıtlıysa şifre yenileme talimatları iletildi.");
    }
    public record ResetRequest(@NotBlank String token, @NotNull @Size(min = 8, max = 72) String password, @NotNull String repeatPassword) {}
    @PostMapping("/api/auth/reset-password")
    public Map<String, String> reset(@Valid @RequestBody ResetRequest form) {
        accounts.resetPassword(form.token(), form.password(), form.repeatPassword()); return Map.of("redirect", "/login?passwordChanged");
    }
    public record AccessRequest(@NotNull @Pattern(regexp = "customer|employee") String role, @NotBlank String personId, @NotNull @Size(min = 8, max = 72) String password) {}
    @PostMapping("/api/admin/accounts")
    public Map<String, Boolean> provision(@Valid @RequestBody AccessRequest form) {
        accounts.provision(form.role(), form.personId(), form.password()); return Map.of("saved", true);
    }
    @PostMapping("/api/account/photo")
    public ObjectNode upload(@RequestParam("photo") MultipartFile photo) throws java.io.IOException {
        accounts.uploadPhoto(photo.getBytes()); return salon.visibleState();
    }
    @GetMapping("/media/profile/{accountId}")
    public ResponseEntity<byte[]> photo(@PathVariable String accountId) {
        return ResponseEntity.ok().contentType(MediaType.IMAGE_PNG).cacheControl(CacheControl.noStore()).body(accounts.photo(accountId));
    }
}
