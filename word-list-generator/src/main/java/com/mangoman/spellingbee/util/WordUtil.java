package com.mangoman.spellingbee.util;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.apache.commons.collections4.CollectionUtils;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

@NoArgsConstructor(access = AccessLevel.PRIVATE)
public class WordUtil {
    public static Map<List<String>, List<String>> categorizeBasedOnAlphabetGroup(List<List<String>> alphabetGroups, List<String> wordList) {

        try {
            Map<List<String>, List<String>> categorizedWords = initializeCategorizedWordsMap(alphabetGroups);
            if (CollectionUtils.isNotEmpty(wordList)) {
                for (String word : wordList) {
                    String firstChar = String.valueOf(word.charAt(0)).toUpperCase();
                    for (List<String> alphabetGroup : alphabetGroups) {
                        if (alphabetGroup.contains(firstChar)) {
                            categorizedWords.get(new ArrayList<>(alphabetGroup)).add(word);
                            break;
                        }
                    }
                }
            }
            return categorizedWords;
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    public static String replaceSpecialCharacters(String word, Map<String, String> specialCharacters) {
        // TODO: Implement special character replacement logic
        return word;
    }

    private static Map<List<String>, List<String>> initializeCategorizedWordsMap(List<List<String>> alphabetGroups) {
        return alphabetGroups.stream().collect(Collectors.toMap(alphabetGroup -> alphabetGroup, alphabetGroup -> new ArrayList<>()));
    }
}
