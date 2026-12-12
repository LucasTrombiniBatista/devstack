package app.devstack.api.auth;

import app.devstack.api.usuario.ContaRemovidaException;
import app.devstack.api.usuario.PerfilGithub;
import app.devstack.api.usuario.Usuario;
import app.devstack.api.usuario.UsuarioService;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.userinfo.DefaultOAuth2UserService;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserRequest;
import org.springframework.security.oauth2.client.userinfo.OAuth2UserService;
import org.springframework.security.oauth2.core.OAuth2AuthenticationException;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.user.DefaultOAuth2User;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.stereotype.Component;

/**
 * Depois que o GitHub confirma a pessoa: lê o perfil, faz o upsert da conta e devolve um
 * principal só com o id interno e o login. O token do GitHub não sai daqui nem vai para a sessão.
 */
@Component
public class GithubUserService implements OAuth2UserService<OAuth2UserRequest, OAuth2User> {

  public static final String USUARIO_ID = "usuarioId";

  private final OAuth2UserService<OAuth2UserRequest, OAuth2User> github;
  private final UsuarioService usuarios;

  @Autowired
  public GithubUserService(UsuarioService usuarios) {
    this(new DefaultOAuth2UserService(), usuarios);
  }

  GithubUserService(OAuth2UserService<OAuth2UserRequest, OAuth2User> github, UsuarioService usuarios) {
    this.github = github;
    this.usuarios = usuarios;
  }

  @Override
  public OAuth2User loadUser(OAuth2UserRequest request) {
    OAuth2User perfil = github.loadUser(request);
    Usuario usuario;
    try {
      usuario = usuarios.entrarComGithub(paraPerfil(perfil.getAttributes()));
    } catch (ContaRemovidaException e) {
      throw new OAuth2AuthenticationException(new OAuth2Error("conta_removida"), e);
    }
    return principal(usuario);
  }

  static PerfilGithub paraPerfil(Map<String, Object> atributos) {
    Object id = atributos.get("id");
    Object login = atributos.get("login");
    if (!(id instanceof Number numero) || !(login instanceof String texto) || texto.isBlank()) {
      throw new OAuth2AuthenticationException(new OAuth2Error("perfil_invalido"));
    }
    return new PerfilGithub(
        numero.longValue(),
        texto,
        atributos.get("name") instanceof String nome && !nome.isBlank() ? nome : null,
        atributos.get("avatar_url") instanceof String avatar ? avatar : null);
  }

  /** O que fica na sessão: pequeno e serializável. */
  public static OAuth2User principal(Usuario usuario) {
    return new DefaultOAuth2User(
        List.of(new SimpleGrantedAuthority("ROLE_USER")),
        Map.of(USUARIO_ID, usuario.getId().toString(), "login", usuario.getLogin()),
        USUARIO_ID);
  }
}
