package app.devstack.api.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;

class GithubUserServiceTest {

  @Test
  void leSoOPerfilPublico() {
    var perfil =
        GithubUserService.paraPerfil(
            Map.of("id", 42, "login", "octocat", "name", "", "avatar_url", "https://a/42", "email", "x@y"));
    assertThat(perfil.id()).isEqualTo(42L);
    assertThat(perfil.login()).isEqualTo("octocat");
    assertThat(perfil.nome()).isNull();
    assertThat(perfil.avatarUrl()).isEqualTo("https://a/42");
  }

  @Test
  void recusaPerfilSemIdOuLogin() {
    assertThatThrownBy(() -> GithubUserService.paraPerfil(Map.of("login", "sem-id")))
        .isInstanceOf(OAuth2AuthenticationException.class);
  }
}
