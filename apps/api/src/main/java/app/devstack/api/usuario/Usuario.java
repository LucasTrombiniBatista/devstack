package app.devstack.api.usuario;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

/** Conta de uma pessoa. A identidade é o github_id: o login muda se a conta for renomeada. */
@Entity
@Table(name = "usuario")
public class Usuario {

  @Id private UUID id;

  @Column(name = "github_id", nullable = false, unique = true, updatable = false)
  private long githubId;

  @Column(nullable = false)
  private String login;

  private String nome;

  @Column(name = "avatar_url")
  private String avatarUrl;

  private String bio;

  @Column(nullable = false)
  private String idioma = "pt-BR";

  @Column(name = "perfil_publico", nullable = false)
  private boolean perfilPublico = true;

  @Column(name = "ultimo_login_em")
  private Instant ultimoLoginEm;

  @Column(name = "criado_em", nullable = false, updatable = false)
  private Instant criadoEm;

  @Column(name = "atualizado_em", nullable = false)
  private Instant atualizadoEm;

  @Version private Integer versao;

  @Column(name = "removido_em")
  private Instant removidoEm;

  protected Usuario() {}

  public Usuario(long githubId, String login) {
    this.id = UUID.randomUUID();
    this.githubId = githubId;
    this.login = login;
  }

  @PrePersist
  void aoCriar() {
    criadoEm = Instant.now();
    atualizadoEm = criadoEm;
  }

  @PreUpdate
  void aoAtualizar() {
    atualizadoEm = Instant.now();
  }

  /** Copia o perfil público do GitHub a cada entrada. */
  void atualizarDoGithub(String login, String nome, String avatarUrl, Instant agora) {
    this.login = login;
    this.nome = nome;
    this.avatarUrl = avatarUrl;
    this.ultimoLoginEm = agora;
  }

  public void editar(String bio, String idioma, Boolean perfilPublico) {
    if (bio != null) this.bio = bio.isBlank() ? null : bio.strip();
    if (idioma != null) this.idioma = idioma;
    if (perfilPublico != null) this.perfilPublico = perfilPublico;
  }

  public boolean removido() {
    return removidoEm != null;
  }

  public UUID getId() {
    return id;
  }

  public long getGithubId() {
    return githubId;
  }

  public String getLogin() {
    return login;
  }

  public String getNome() {
    return nome;
  }

  public String getAvatarUrl() {
    return avatarUrl;
  }

  public String getBio() {
    return bio;
  }

  public String getIdioma() {
    return idioma;
  }

  public boolean isPerfilPublico() {
    return perfilPublico;
  }

  public Instant getUltimoLoginEm() {
    return ultimoLoginEm;
  }

  public Instant getCriadoEm() {
    return criadoEm;
  }
}
