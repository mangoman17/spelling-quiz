package com.mangoman.spellingbee.service;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mangoman.spellingbee.config.model.BeeConfig;
import com.mangoman.spellingbee.model.WordDetail;
import com.mangoman.spellingbee.model.WordLevel;
import com.mangoman.spellingbee.util.WordUtil;
import lombok.AllArgsConstructor;
import lombok.SneakyThrows;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.io.FileUtils;
import org.slf4j.MDC;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Service;

import java.io.File;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@Slf4j
@Service
@AllArgsConstructor
public class WordListBuilderService implements CommandLineRunner {

    private final ObjectMapper objectMapper;

    private final BeeConfig beeConfig;

    private final DictionaryApiService dictionaryApiService;

    @Override
    @SneakyThrows
    public void run(String... args) {
        File parentDirectory = new File(beeConfig.getParentDirectory());

        if (!parentDirectory.exists() || !parentDirectory.isDirectory()) {
            throw new IllegalArgumentException("Invalid parent directory: " + beeConfig.getParentDirectory());
        }

        List<File> files = Arrays.stream(parentDirectory.listFiles())
            .filter(File::isFile)
            .filter(File::exists)
            .filter(file -> file.getName().endsWith(beeConfig.getAllowedFileExtension()))
            .toList();

        if (!files.isEmpty()) {
            log.info("Starting to process these files (count={}). {}", files.size(), files);
            List<WordLevel> wordLevels = new ArrayList<>();
            for (File file : files) {
                MDC.put("file", file.getCanonicalFile().getName());
                wordLevels.addAll(processFile(file));
            }
            wordLevels = new ArrayList<>(wordLevels.stream()
                .filter(wordLevel -> CollectionUtils.isNotEmpty(wordLevel.getWords()))
                .toList());

            Collections.sort(wordLevels);
            FileUtils.write(new File(beeConfig.getOutputFileName()),
                objectMapper.writerWithDefaultPrettyPrinter().writeValueAsString(wordLevels),
                StandardCharsets.UTF_8, false);
            log.info("Created output file: {}", beeConfig.getOutputFileName());
        } else {
            log.warn("No files found in the directory: {}", beeConfig.getParentDirectory());
        }

        System.exit(0);
    }

    private List<WordLevel> processFile(File file) {
        List<WordLevel> wordLevels = null;
        try {
            String fullFileName = file.getName();
            String fileName = fullFileName.contains(".") ?
                fullFileName.substring(0, fullFileName.lastIndexOf('.')) : fullFileName;

            List<String> words = readFile(file).stream()
                .map(WordUtil::replaceSpecialCharacters)
                .toList();

            MDC.put("wordCount", String.valueOf(words.size()));
            log.info("Starting to process the file: {} with {} words", fullFileName, words.size());

            Map<List<String>, List<String>> categorizedWords = WordUtil.categorizeBasedOnAlphabetGroup(beeConfig.getAlphabetGroups(), words);

            wordLevels = categorizedWords.entrySet().stream()
                .map(entry -> {
                    List<String> key = entry.getKey();
                    Collections.sort(key);

                    List<WordDetail> wordDetails = entry.getValue().stream()
                        .map(dictionaryApiService::fetchWordDetail)
                        .toList();

                    wordDetails = new ArrayList<>(wordDetails);
                    Collections.sort(wordDetails);

                    String wordLevel = fileName + " - " + key.stream()
                        .map(Object::toString)
                        .collect(Collectors.joining(","))
                        + String.format(" [%d]", wordDetails.size());

                    return new WordLevel(wordLevel, wordDetails);
                })
                .toList();

            return wordLevels;
        } catch (Exception e) {
            String message = "Failed to process file: " + file.getName();
            log.error(message, e);
            throw new RuntimeException(message, e);
        } finally {
            MDC.clear();
        }
    }

    @SneakyThrows
    private List<String> readFile(File file) {
        String content = FileUtils.readFileToString(file, StandardCharsets.UTF_8);
        return Arrays.asList(content.split("\n"));
    }
}
