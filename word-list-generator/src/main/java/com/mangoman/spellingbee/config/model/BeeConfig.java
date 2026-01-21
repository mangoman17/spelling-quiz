package com.mangoman.spellingbee.config.model;

import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class BeeConfig {
    private String parentDirectory;
    private String outputFileName;
    private boolean dictionaryApiEnabled;
    private String dictionaryApiUrl;
    private List<List<String>> alphabetGroups;
    private Map<String, String> specialCharacters;
}
