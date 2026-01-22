package com.mangoman.spellingbee.config.model;

import lombok.Data;

import java.util.List;
import java.util.Map;

@Data
public class BeeConfig {
    private String parentDirectory;
    private String outputFileName;
    private String allowedFileExtension;

    private boolean dictionaryApiEnabled;
    private String dictionaryApiUrl;
    private Long dictionaryApiWaitDelayMs;
    private String dictionaryApiAppId;
    private String dictionaryApiAppKey;

    private String jsonPathForOrigin;
    private String jsonPathForDefinition;
    private String jsonPathForPartOfSpeech;

    private List<List<String>> alphabetGroups;

}
