/**
 * Put this class any Java porject and add Lombok and Gson dependencies to the project to run it.
 */

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import com.google.gson.JsonArray;
import com.google.gson.JsonObject;
import com.google.gson.JsonParser;
import lombok.ToString;
import lombok.extern.slf4j.Slf4j;

import java.io.FileWriter;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

@Slf4j
public class BeeWordsJsonGenerator {

    @ToString
    static class WordDetail {
        String word;
        String partOfSpeech;
        String origin;
        String definition;

        WordDetail(String word, String partOfSpeech, String origin, String definition) {
            this.word = word;
            this.partOfSpeech = partOfSpeech;
            this.origin = origin;
            this.definition = definition;
        }
    }

    static class LevelWords {
        String level;
        List<WordDetail> words;

        LevelWords(String level, List<WordDetail> words) {
            this.level = level;
            this.words = words;
        }
    }

    private static final String DIR = "/Parent-Directory/";
    private static final String TARGET_FILE = DIR + "bee-words.json";

    private static final String[] LEVELS = {"1-bee", "2-bee", "3-bee"};

    private static final String[] FILES = Arrays.stream(LEVELS)
        .map(level -> DIR + level + ".txt")
        .toArray(String[]::new);

    private static final String API_URL = "https://api.dictionaryapi.dev/api/v2/entries/en/";

    public static void main(String[] args) throws Exception {
        List<LevelWords> allLevels = new ArrayList<>();
        HttpClient client = HttpClient.newHttpClient();

        for (int i = 0; i < LEVELS.length; i++) {
            String level = LEVELS[i];
            String filePath = FILES[i];
            List<WordDetail> wordDetails = new ArrayList<>();

            List<String> words = Files.readAllLines(Paths.get(filePath));
            for (String word : words) {
                word = word.trim();
                if (word.isEmpty()) {
                    continue;
                }
                WordDetail detail = fetchWordDetail(client, word);
                wordDetails.add(detail);
                Thread.sleep(250); // To avoid rate limiting
            }
            allLevels.add(new LevelWords(level, wordDetails));
        }

        Gson gson = new GsonBuilder().setPrettyPrinting().create();
        String jsonOutput = gson.toJson(allLevels);

        try (FileWriter writer = new FileWriter(TARGET_FILE)) {
            writer.write(jsonOutput);
        }
        log.info("Output written to {}", TARGET_FILE);
    }

    private static WordDetail fetchWordDetail(HttpClient client, String word) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(API_URL + URLEncoder.encode(word, StandardCharsets.UTF_8)))
                .GET()
                .build();
            HttpResponse<String> response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() == 200) {
                JsonArray arr = JsonParser.parseString(response.body()).getAsJsonArray();
                if (arr.size() > 0) {
                    JsonObject entry = arr.get(0).getAsJsonObject();
                    String partOfSpeech = "";
                    String definition = "";
                    String origin = entry.has("origin") ? entry.get("origin").getAsString() : "Unknown";
                    if (entry.has("meanings")) {
                        JsonArray meanings = entry.getAsJsonArray("meanings");
                        if (meanings.size() > 0) {
                            JsonObject meaning = meanings.get(0).getAsJsonObject();
                            partOfSpeech = meaning.has("partOfSpeech") ? meaning.get("partOfSpeech").getAsString() : "";
                            JsonArray definitions = meaning.getAsJsonArray("definitions");
                            if (definitions.size() > 0) {
                                JsonObject defObj = definitions.get(0).getAsJsonObject();
                                definition = defObj.has("definition") ? defObj.get("definition").getAsString() : "";
                            }
                        }
                    }
                    WordDetail wordDetail = new WordDetail(word, partOfSpeech, origin, definition);
                    log.info("Word details for word: {} - {}", word, wordDetail);
                    return wordDetail;
                }
            }
        } catch (Exception e) {
            log.error("Error fetching details for word: {}", word, e);
        }
        return new WordDetail(word, "", "Unknown", "");
    }
}