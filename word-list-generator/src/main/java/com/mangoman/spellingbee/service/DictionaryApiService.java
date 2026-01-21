package com.mangoman.spellingbee.service;

import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import com.mangoman.spellingbee.config.model.BeeConfig;
import com.mangoman.spellingbee.model.WordDetail;
import lombok.AllArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;

@Service
@Slf4j
@AllArgsConstructor
public class DictionaryApiService {

    private static final String UNKNOWN = "Unknown";
    private static final String ORIGIN = "origin";
    private static final String MEANINGS = "meanings";
    private static final String PART_OF_SPEECH = "partOfSpeech";
    private static final String DEFINITIONS = "definitions";
    private static final String DEFINITION = "definition";

    private final BeeConfig beeConfig;

    private final HttpClient httpClient;

    public WordDetail fetchWordDetail(String word) {

        if (!beeConfig.isDictionaryApiEnabled()) {
            log.debug("Dictionary API is disabled. {}", word);
            return new WordDetail(word, UNKNOWN, UNKNOWN, UNKNOWN, false);
        }

        try {
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(beeConfig.getDictionaryApiUrl() + URLEncoder.encode(word, StandardCharsets.UTF_8)))
                .GET()
                .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonArray arr = JsonParser.parseString(response.body()).getAsJsonArray();
                if (arr != null && !arr.isEmpty()) {
                    JsonObject entry = arr.get(0).getAsJsonObject();
                    String partOfSpeech = "";
                    String definition = "";
                    String origin = entry.has(ORIGIN) ? entry.get(ORIGIN).getAsString() : UNKNOWN;
                    if (entry.has(MEANINGS)) {
                        JsonArray meanings = entry.getAsJsonArray(MEANINGS);
                        if (meanings != null && !meanings.isEmpty()) {
                            JsonObject meaning = meanings.get(0).getAsJsonObject();
                            partOfSpeech = meaning.has(PART_OF_SPEECH) ? meaning.get(PART_OF_SPEECH).getAsString() : "";
                            JsonArray definitions = meaning.getAsJsonArray(DEFINITIONS);
                            if (definitions != null && !definitions.isEmpty()) {
                                JsonObject defObj = definitions.get(0).getAsJsonObject();
                                definition = defObj.has(DEFINITION) ? defObj.get(DEFINITION).getAsString() : "";
                            }
                        }
                    }
                    WordDetail wordDetail = new WordDetail(word, partOfSpeech, origin, definition, true);
                    log.info("Word details for word: {} - {}", word, wordDetail);
                    return wordDetail;
                }
            }
            log.error("Could not fetch details for word: {}. Status Code: {}, Response Body: {}", word, response.statusCode(), response.body());
            return getEmptyWordDetail(word);
        } catch (Exception e) {
            log.error("Error fetching details for word: {}", word, e);
            return getEmptyWordDetail(word);
        }
    }

    private WordDetail getEmptyWordDetail(String word) {
        return new WordDetail(word, UNKNOWN, UNKNOWN, UNKNOWN, false);
    }
}
