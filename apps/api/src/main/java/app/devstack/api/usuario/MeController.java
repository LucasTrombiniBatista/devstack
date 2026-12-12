package app.devstack.api.usuario;

import app.devstack.api.auth.GithubUserService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.time.Instant;
import java.util.UUID;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/me")
class MeController {

  private final UsuarioService usuarios;

  MeController(UsuarioService usuarios) {
    this.usuarios = usuarios;
  }

  @GetMapping
  Me me(@AuthenticationPrincipal OAuth2User principal) {
    return usuarios.buscarAtivo(id(principal)).map(Me::de).orElseThrow(MeController::semConta);
  }

  @PatchMapping
  Me editar(@AuthenticationPrincipal OAuth2User principal, @Valid @RequestBody EdicaoMe edicao) {
    return usuarios
        .editar(id(principal), edicao.bio(), edicao.idioma(), edicao.perfilPublico())
        .map(Me::de)
        .orElseThrow(MeController::semConta);
  }

  private static UUID id(OAuth2User principal) {
    return UUID.fromString(principal.getAttribute(GithubUserService.USUARIO_ID));
  }

  // Conta excluída depois do login: a sessão não vale mais.
  private static ResponseStatusException semConta() {
    return new ResponseStatusException(HttpStatus.UNAUTHORIZED);
  }

  record Me(
      UUID id,
      String login,
      String nome,
      String avatarUrl,
      String bio,
      String idioma,
      boolean perfilPublico,
      Instant criadoEm) {

    static Me de(Usuario u) {
      return new Me(
          u.getId(),
          u.getLogin(),
          u.getNome(),
          u.getAvatarUrl(),
          u.getBio(),
          u.getIdioma(),
          u.isPerfilPublico(),
          u.getCriadoEm());
    }
  }

  record EdicaoMe(
      @Size(max = 280) String bio,
      @Pattern(regexp = "pt-BR|en") String idioma,
      Boolean perfilPublico) {}
}
