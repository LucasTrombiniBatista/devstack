package app.devstack.api.auth;

import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

/** Garante o cookie XSRF-TOKEN antes da primeira requisição que altera dados. */
@RestController
class CsrfController {

  @GetMapping("/auth/csrf")
  ResponseEntity<Void> csrf(CsrfToken token) {
    token.getToken(); // carregar o token faz o Spring escrever o cookie
    return ResponseEntity.noContent().build();
  }
}
