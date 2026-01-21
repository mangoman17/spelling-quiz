package com.mangoman.spellingbee;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.builder.SpringApplicationBuilder;

@Slf4j
@SpringBootApplication
public class BeeWordsGeneratorApplication {

    public static void main(String[] args) throws Exception {
        new SpringApplicationBuilder(BeeWordsGeneratorApplication.class)
            .run(args);
    }


}