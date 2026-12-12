package app.devstack.api.usuario;

public class ContaRemovidaException extends RuntimeException {

  public ContaRemovidaException() {
    super("conta removida");
  }
}
