package app.devstack.api;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oauth2Login;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import app.devstack.api.auth.GithubUserService;
import app.devstack.api.usuario.ContaRemovidaException;
import app.devstack.api.usuario.PerfilGithub;
import app.devstack.api.usuario.Usuario;
import app.devstack.api.usuario.UsuarioService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

@Import(TestcontainersConfiguration.class)
@SpringBootTest
@AutoConfigureMockMvc
class AuthIntegrationTest {

  @Autowired MockMvc mvc;
  @Autowired UsuarioService usuarios;
  @Autowired JdbcTemplate jdbc;

  private Usuario entrar(long githubId, String login) {
    return usuarios.entrarComGithub(
        new PerfilGithub(githubId, login, "Pessoa " + login, "https://avatars/" + githubId));
  }

  @Test
  void primeiroLoginCriaContaESeguintesAtualizamSemTrocarId() {
    Usuario primeiro = entrar(1001, "antigo");
    Usuario segundo = entrar(1001, "novo-login");

    assertThat(segundo.getId()).isEqualTo(primeiro.getId());
    assertThat(segundo.getLogin()).isEqualTo("novo-login");
    assertThat(jdbc.queryForObject("select count(*) from usuario where github_id = 1001", Long.class))
        .isEqualTo(1);
  }

  @Test
  void contaRemovidaNaoEntraDeNovo() {
    Usuario usuario = entrar(1002, "removida");
    jdbc.update("update usuario set removido_em = now() where id = ?", usuario.getId());

    org.assertj.core.api.Assertions.assertThatThrownBy(() -> entrar(1002, "removida"))
        .isInstanceOf(ContaRemovidaException.class);
  }

  @Test
  void meSemLoginDa401() throws Exception {
    mvc.perform(get("/me")).andExpect(status().isUnauthorized());
  }

  @Test
  void meDevolveAConta() throws Exception {
    Usuario usuario = entrar(1003, "octo");
    mvc.perform(get("/me").with(oauth2Login().oauth2User(GithubUserService.principal(usuario))))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.id").value(usuario.getId().toString()))
        .andExpect(jsonPath("$.login").value("octo"))
        .andExpect(jsonPath("$.idioma").value("pt-BR"));
  }

  @Test
  void editarPedeCsrfEValida() throws Exception {
    Usuario usuario = entrar(1004, "edita");
    var login = oauth2Login().oauth2User(GithubUserService.principal(usuario));
    String corpo = "{\"bio\":\"Estudando Java\",\"idioma\":\"en\",\"perfilPublico\":false}";

    mvc.perform(patch("/me").with(login).contentType(MediaType.APPLICATION_JSON).content(corpo))
        .andExpect(status().isForbidden());

    mvc.perform(
            patch("/me").with(login).with(csrf()).contentType(MediaType.APPLICATION_JSON).content(corpo))
        .andExpect(status().isOk())
        .andExpect(jsonPath("$.bio").value("Estudando Java"))
        .andExpect(jsonPath("$.idioma").value("en"))
        .andExpect(jsonPath("$.perfilPublico").value(false));

    // Erros saem no formato Problem Details (RFC 9457).
    mvc.perform(
            patch("/me")
                .with(login)
                .with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"idioma\":\"fr\"}"))
        .andExpect(status().isBadRequest())
        .andExpect(header().string("Content-Type", "application/problem+json"));
  }

  @Test
  void logoutDa204() throws Exception {
    Usuario usuario = entrar(1005, "sai");
    mvc.perform(
            post("/auth/logout")
                .with(oauth2Login().oauth2User(GithubUserService.principal(usuario)))
                .with(csrf()))
        .andExpect(status().isNoContent());
  }

  @Test
  void entrarComGithubRedirecionaComCallbackSobApi() throws Exception {
    mvc.perform(get("/api/oauth2/authorization/github").contextPath("/api"))
        .andExpect(status().is3xxRedirection())
        .andExpect(
            header()
                .string(
                    "Location",
                    org.hamcrest.Matchers.allOf(
                        org.hamcrest.Matchers.startsWith("https://github.com/login/oauth/authorize"),
                        org.hamcrest.Matchers.containsString(
                            "redirect_uri=http://localhost/api/login/oauth2/code/github"),
                        org.hamcrest.Matchers.containsString("scope=read:user"))));
  }

  @Test
  void healthEhPublico() throws Exception {
    mvc.perform(get("/actuator/health")).andExpect(status().isOk());
  }
}
