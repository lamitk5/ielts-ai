package com.ieltsaitutor.auth;

import java.util.Arrays;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.CorsRegistry;
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import com.ieltsaitutor.rag.admin.AdminTokenInterceptor;

@Configuration
public class AuthWebMvcConfig implements WebMvcConfigurer {
    private final AuthInterceptor authInterceptor;
    private final AdminTokenInterceptor adminTokenInterceptor;
    private final String[] allowedOrigins;

    public AuthWebMvcConfig(AuthInterceptor authInterceptor, AdminTokenInterceptor adminTokenInterceptor) {
        this(authInterceptor, adminTokenInterceptor, "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5175,http://127.0.0.1:5175");
    }

    @Autowired
    public AuthWebMvcConfig(
            AuthInterceptor authInterceptor,
            AdminTokenInterceptor adminTokenInterceptor,
            @Value("${security.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173,http://localhost:5175,http://127.0.0.1:5175}") String allowedOriginsCsv) {
        this.authInterceptor = authInterceptor;
        this.adminTokenInterceptor = adminTokenInterceptor;
        this.allowedOrigins = Arrays.stream((allowedOriginsCsv == null ? "" : allowedOriginsCsv).split(","))
                .map(String::trim)
                .filter(origin -> !origin.isEmpty() && !"*".equals(origin))
                .toArray(String[]::new);
    }

    @Override
    public void addInterceptors(InterceptorRegistry registry) {
        registry.addInterceptor(authInterceptor).addPathPatterns("/api/**");
        registry.addInterceptor(adminTokenInterceptor).addPathPatterns("/api/admin/rag/**");
    }

    @Override
    public void addCorsMappings(CorsRegistry registry) {
        if (allowedOrigins.length == 0) return;
        registry.addMapping("/api/**")
                .allowedOrigins(allowedOrigins)
                .allowedMethods("GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS")
                .allowedHeaders("Authorization", "Content-Type", "X-Admin-Token", "Idempotency-Key")
                .maxAge(3600);
    }
}
