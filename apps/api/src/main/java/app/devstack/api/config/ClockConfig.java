package app.devstack.api.config;

import java.time.Clock;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration(proxyBeanMethods = false)
class ClockConfig {

  /** Relógio injetável: os testes trocam por um fixo. */
  @Bean
  Clock clock() {
    return Clock.systemUTC();
  }
}
