package app.devstack.api.usuario;

import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UsuarioService {

  private final UsuarioRepository repository;
  private final Clock clock;

  public UsuarioService(UsuarioRepository repository, Clock clock) {
    this.repository = repository;
    this.clock = clock;
  }

  /**
   * Cria a conta no primeiro login e atualiza login, nome e avatar nos seguintes.
   *
   * @throws ContaRemovidaException se a pessoa excluiu a conta (LGPD): não volta sozinha.
   */
  @Transactional
  public Usuario entrarComGithub(PerfilGithub perfil) {
    Usuario usuario =
        repository
            .findByGithubId(perfil.id())
            .orElseGet(() -> new Usuario(perfil.id(), perfil.login()));
    if (usuario.removido()) throw new ContaRemovidaException();
    usuario.atualizarDoGithub(perfil.login(), perfil.nome(), perfil.avatarUrl(), Instant.now(clock));
    return repository.save(usuario);
  }

  @Transactional(readOnly = true)
  public Optional<Usuario> buscarAtivo(UUID id) {
    return repository.findById(id).filter(u -> !u.removido());
  }

  @Transactional
  public Optional<Usuario> editar(UUID id, String bio, String idioma, Boolean perfilPublico) {
    return buscarAtivo(id)
        .map(
            u -> {
              u.editar(bio, idioma, perfilPublico);
              return repository.save(u);
            });
  }
}
