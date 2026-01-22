package com.mangoman.spellingbee.util;

import lombok.AccessLevel;
import lombok.NoArgsConstructor;
import org.apache.commons.collections4.CollectionUtils;
import org.apache.commons.lang3.StringUtils;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Supplier;
import java.util.stream.Collectors;

@NoArgsConstructor(access = AccessLevel.PRIVATE)
public class WordUtil {
    private final static Map<Character, Set<Character>> SPECIAL_CHAR_MAP;

    static {
        SPECIAL_CHAR_MAP = new HashMap<>();
        SPECIAL_CHAR_MAP.put('a', Set.of('á', 'à', 'â', 'ä', 'ã', 'å'));
        SPECIAL_CHAR_MAP.put('e', Set.of('é', 'è', 'ê', 'ë', 'ē', 'ė', 'ę'));
        SPECIAL_CHAR_MAP.put('i', Set.of('ì', 'í', 'î', 'ï', 'ī', 'į', 'ı'));
        SPECIAL_CHAR_MAP.put('o', Set.of('ó', 'ò', 'ô', 'ö', 'õ', 'ø', 'ō'));
        SPECIAL_CHAR_MAP.put('u', Set.of('ú', 'ù', 'ü', 'û', 'ū', 'ů', 'ų'));
        SPECIAL_CHAR_MAP.put('c', Set.of('ç', 'ć', 'č', 'ĉ', 'ċ'));
        SPECIAL_CHAR_MAP.put('n', Set.of('ñ', 'ń', 'ň', 'ņ', 'ŋ'));
        SPECIAL_CHAR_MAP.put('A', Set.of('Á', 'À', 'Â', 'Ä', 'Ã', 'Å', 'Ā', 'Ă', 'Ą'));
        SPECIAL_CHAR_MAP.put('E', Set.of('É', 'È', 'Ê', 'Ë', 'Ē', 'Ė', 'Ę'));
        SPECIAL_CHAR_MAP.put('O', Set.of('Ó', 'Ò', 'Ô', 'Ö', 'Õ', 'Ø', 'Ō', 'Ő'));
        SPECIAL_CHAR_MAP.put('U', Set.of('Ú', 'Ù', 'Ü', 'Û', 'Ū', 'Ů', 'Ų', 'Ű'));
        SPECIAL_CHAR_MAP.put('N', Set.of('Ñ', 'Ń', 'Ň', 'Ņ', 'Ŋ'));
        SPECIAL_CHAR_MAP.put('C', Set.of('Ç', 'Ć', 'Č', 'Ĉ', 'Ċ', 'Ģ'));
        SPECIAL_CHAR_MAP.put('I', Set.of('Í', 'Ì', 'Î', 'Ï', 'Ī', 'Į', 'İ', 'Ĩ'));
        SPECIAL_CHAR_MAP.put(' ', Set.of('-'));
    }

    /**
     * Categorizes words based on the first character belonging to specified alphabet groups
     *
     * @param alphabetGroups List of alphabet groups (each group is a list of characters)
     * @param wordList       List of words to be categorized
     * @return Map where each key is an alphabet group and the value is the list of words starting with characters from that group
     */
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

    /**
     * Replaces special characters in a word with their standard equivalents
     * @param word
     * @return
     */
    public static String replaceSpecialCharacters(String word) {
        if (StringUtils.isBlank(word)) {
            throw new IllegalArgumentException("Word cannot be null");
        }

        char[] characters = word.toCharArray();
        int idx = 0;
        boolean isWordUpdated = false;

        for (Character character : characters) {
            for (Map.Entry<Character, Set<Character>> entry : SPECIAL_CHAR_MAP.entrySet()) {
                if (entry.getValue().contains(character)) {
                    characters[idx] = entry.getKey();
                    isWordUpdated = true;
                }
            }
            idx++;
        }
        if (isWordUpdated) {
            return new String(characters);
        } else {
            return word;
        }
    }

    /**
     * Checks nullable object value
     *
     * @param supplier
     * @param <T>
     * @return
     */
    public static <T> T nullable(Supplier<T> supplier, T defaultValue) {
        try {
            T value = supplier.get();
            return value != null ? value : defaultValue;
        } catch (Exception e) {
            return defaultValue;
        }
    }

    private static Map<List<String>, List<String>> initializeCategorizedWordsMap(List<List<String>> alphabetGroups) {
        return alphabetGroups.stream().collect(Collectors.toMap(alphabetGroup -> alphabetGroup, alphabetGroup -> new ArrayList<>()));
    }
}
