package app.devstack.api.usuario;

/** O que a API do GitHub devolve em /user e o app guarda. Token e email ficam de fora. */
public record PerfilGithub(long id, String login, String nome, String avatarUrl) {}
