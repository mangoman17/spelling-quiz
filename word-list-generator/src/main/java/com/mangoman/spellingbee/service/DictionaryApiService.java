package com.mangoman.spellingbee.service;

import com.jayway.jsonpath.DocumentContext;
import com.jayway.jsonpath.JsonPath;
import com.mangoman.spellingbee.config.model.BeeConfig;
import com.mangoman.spellingbee.constant.BeeConstants;
import com.mangoman.spellingbee.model.WordDetail;
import com.mangoman.spellingbee.util.WordUtil;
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

    private final BeeConfig beeConfig;

    private final HttpClient httpClient;

    public WordDetail fetchWordDetail(String word) {

        if (!beeConfig.isDictionaryApiEnabled()) {
            log.info("Dictionary API is disabled. {}", word);
            return new WordDetail(word, BeeConstants.UNKNOWN, BeeConstants.UNKNOWN, BeeConstants.UNKNOWN, false);
        }

        String requestedUri = beeConfig.getDictionaryApiUrl().replace(
            BeeConstants.PLACE_HOLDER_WORD,
            URLEncoder.encode(word, StandardCharsets.UTF_8));
        log.debug("Fetching word detail for word: {}. requestUri {}", word, requestedUri);

        try {
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(requestedUri))
                .GET()
                .build();

            HttpResponse<String> httpResponse = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (httpResponse != null && httpResponse.statusCode() == 200 && httpResponse.body() != null) {
                WordDetail wordDetail = getWordDetailFromResponse(word, httpResponse.body());
                log.debug("Word fetched successfully for word: {} - {}", word, wordDetail);
                log.info("Word fetched successfully for word: {}", word);
                    return wordDetail;
            } else {
                log.warn("Could not fetch details for word: {}. httpStatus: {}", word,
                    WordUtil.nullable(() -> httpResponse.statusCode(), null));
                return getEmptyWordDetail(word);
            }
        } catch (Exception e) {
            log.warn("Error fetching details for word: {}. requestUri: {}", word, requestedUri, e);
            return getEmptyWordDetail(word);
        } finally {
            try {
                Thread.sleep(beeConfig.getDictionaryApiWaitDelayMs());
            } catch (InterruptedException ie) {
                log.error("Thread interrupted while waiting between API calls.", ie);
                Thread.currentThread().interrupt();
            }
        }
    }

    private WordDetail getWordDetailFromResponse(String word, String responseBody) {

        DocumentContext jsonContext = JsonPath.parse(responseBody);

        String origin = getDataFromJsonPath(word, responseBody, jsonContext, beeConfig.getJsonPathForOrigin());
        String definition = getDataFromJsonPath(word, responseBody, jsonContext, beeConfig.getJsonPathForDefinition());
        String partOfSpeech = getDataFromJsonPath(word, responseBody, jsonContext, beeConfig.getJsonPathForPartOfSpeech());

        return WordDetail.builder()
            .word(word)
            .isSuccessfulFetch(true)
            .origin(origin)
            .definition(definition)
            .partOfSpeech(partOfSpeech)
            .build();
    }

    private WordDetail getEmptyWordDetail(String word) {
        return new WordDetail(word, BeeConstants.UNKNOWN, BeeConstants.UNKNOWN, BeeConstants.UNKNOWN, false);
    }

    private String getDataFromJsonPath(String word, String responseBody, DocumentContext jsonContext, String jsonPath) {
        try {
            return WordUtil.nullable(() -> jsonContext.read(jsonPath), BeeConstants.UNKNOWN);
        } catch (Exception e) {
            log.warn("Could not read data from JSON path. word: {}, jsonPath: {}, responseBody: {}", word, responseBody, jsonPath, e);
            return BeeConstants.UNKNOWN;
        }
    }
}
