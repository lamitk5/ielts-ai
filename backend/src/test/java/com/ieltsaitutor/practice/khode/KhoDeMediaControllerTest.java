package com.ieltsaitutor.practice.khode;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.file.Files;
import java.nio.file.Path;

import org.hamcrest.Matchers;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class KhoDeMediaControllerTest {

    @Test
    void streamsValidAudioAndBlocksAnswerKeysAndTraversal(@TempDir Path tempDir) throws Exception {
        Path listeningDir = tempDir.resolve("listening/demo");
        Files.createDirectories(listeningDir);
        Files.write(listeningDir.resolve("sample.mp3"), new byte[]{'I', 'D', '3', 3, 0, 0});
        Files.write(listeningDir.resolve("Question_Paper.pdf"), "%PDF-1.4\n".getBytes());
        Files.write(listeningDir.resolve("Answer_Key.pdf"), "%PDF-1.4\n".getBytes());

        KhoDeCatalogService catalog = new KhoDeCatalogService(null, tempDir.toString());
        MockMvc mvc = MockMvcBuilders.standaloneSetup(new KhoDeMediaController(catalog)).build();

        mvc.perform(get("/api/practice/kho-de/media/listening/demo/sample.mp3"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", Matchers.containsString("audio/mpeg")));

        mvc.perform(get("/api/practice/kho-de/media/listening/demo/Question_Paper.pdf"))
                .andExpect(status().isOk())
                .andExpect(header().string("Content-Type", Matchers.containsString("application/pdf")));

        mvc.perform(get("/api/practice/kho-de/media/listening/demo/Answer_Key.pdf"))
                .andExpect(status().isForbidden());

        mvc.perform(get("/api/practice/kho-de/media/listening/../../pom.xml"))
                .andExpect(status().is4xxClientError());
    }
}
