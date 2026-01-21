package com.mangoman.spellingbee.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.mangoman.spellingbee.config.model.BeeConfig;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.net.http.HttpClient;

@Configuration
public class ConfigInitializer {

    @Bean
    ObjectMapper objectMapper() {
        ObjectMapper mapper = new ObjectMapper();
        mapper.configure(SerializationFeature.FAIL_ON_EMPTY_BEANS, false);
        return mapper;
    }

    @Bean
    @ConfigurationProperties("app.bee")
    BeeConfig beeConfig() {
        return new BeeConfig();
    }

    @Bean
    HttpClient httpClient() {
        return HttpClient.newHttpClient();
    }

}
