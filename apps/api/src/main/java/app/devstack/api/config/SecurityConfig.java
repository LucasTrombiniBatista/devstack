package app.devstack.api.config;

import app.devstack.api.auth.GithubUserService;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.authentication.logout.HttpStatusReturningLogoutSuccessHandler;

@Configuration(proxyBeanMethods = false)
@EnableConfigurationProperties(AppProperties.class)
class SecurityConfig {

  @Bean
  SecurityFilterChain api(HttpSecurity http, GithubUserService githubUsers, AppProperties app)
      throws Exception {
    http.authorizeHttpRequests(
            auth ->
                auth.requestMatchers("/actuator/health", "/error")
                    .permitAll()
                    .requestMatchers(HttpMethod.GET, "/auth/csrf")
                    .permitAll()
                    .anyRequest()
                    .authenticated())
        // A API responde 401 em vez de redirecionar para uma tela de login.
        .exceptionHandling(e -> e.authenticationEntryPoint(new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED)))
        .oauth2Login(
            login ->
                login
                    .userInfoEndpoint(info -> info.userService(githubUsers))
                    .defaultSuccessUrl(app.loginSuccessUrl(), true)
                    .failureUrl(app.loginFailureUrl()))
        .logout(
            logout ->
                logout
                    .logoutUrl("/auth/logout")
                    .deleteCookies("DEVSTACK_SESSION")
                    .logoutSuccessHandler(new HttpStatusReturningLogoutSuccessHandler(HttpStatus.NO_CONTENT)))
        // Cookie XSRF-TOKEN legível pelo app, que o devolve no cabeçalho X-XSRF-TOKEN.
        .csrf(csrf -> csrf.spa());
    return http.build();
  }
}
