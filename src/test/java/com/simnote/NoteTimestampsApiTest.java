package com.simnote;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.jayway.jsonpath.JsonPath;
import java.time.Instant;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class NoteTimestampsApiTest {

    private static final String JSON = "application/json";
    private static final String PASSWORD = "password1";

    @Autowired
    private MockMvc mvc;

    @Test
    void listReturnsNonNullIso8601CreatedAtAndUpdatedAtForEveryNote() throws Exception {
        MockHttpSession session = registerAndLogin("tslist");
        createNote(session, "One", "a");
        createNote(session, "Two", "b");

        String body = mvc.perform(get("/api/notes").session(session))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();

        List<String> created = JsonPath.read(body, "$[*].createdAt");
        List<String> updated = JsonPath.read(body, "$[*].updatedAt");
        assertThat(created).hasSize(2).doesNotContainNull();
        assertThat(updated).hasSize(2).doesNotContainNull();
        created.forEach(value -> assertThat(Instant.parse(value)).isNotNull());
        updated.forEach(value -> assertThat(Instant.parse(value)).isNotNull());
        // Existing fields remain (NFR-002).
        assertThat(JsonPath.<List<Object>>read(body, "$[*].id")).hasSize(2).doesNotContainNull();
        assertThat(JsonPath.<List<String>>read(body, "$[*].title")).containsExactlyInAnyOrder("One", "Two");
        assertThat(JsonPath.<List<String>>read(body, "$[*].content")).containsExactlyInAnyOrder("a", "b");
    }

    @Test
    void updateChangesUpdatedAtButNotCreatedAtAndOrdersNewestFirst() throws Exception {
        MockHttpSession session = registerAndLogin("tsupdate");
        long first = createNote(session, "First", "a");
        Thread.sleep(25);
        long second = createNote(session, "Second", "b");
        Thread.sleep(25);

        String before = read(session, first);
        mvc.perform(put("/api/notes/" + first).session(session).with(csrf()).contentType(JSON)
                        .content("{\"title\":\"First edited\",\"content\":\"a2\"}"))
                .andExpect(status().isOk());
        String after = read(session, first);

        Instant createdBefore = Instant.parse(JsonPath.read(before, "$.createdAt"));
        Instant createdAfter = Instant.parse(JsonPath.read(after, "$.createdAt"));
        Instant updatedBefore = Instant.parse(JsonPath.read(before, "$.updatedAt"));
        Instant updatedAfter = Instant.parse(JsonPath.read(after, "$.updatedAt"));
        assertThat(createdAfter).isEqualTo(createdBefore);
        assertThat(updatedAfter).isAfter(updatedBefore);

        String list = mvc.perform(get("/api/notes").session(session))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        List<Number> ids = JsonPath.read(list, "$[*].id");
        assertThat(ids).extracting(Number::longValue).containsExactly(first, second);
    }

    private String read(MockHttpSession session, long id) throws Exception {
        return mvc.perform(get("/api/notes/" + id).session(session))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
    }

    private MockHttpSession registerAndLogin(String username) throws Exception {
        String credentials = "{\"username\":\"" + username + "\",\"password\":\"" + PASSWORD + "\"}";
        mvc.perform(post("/api/auth/register").with(csrf()).contentType(JSON).content(credentials))
                .andExpect(status().isCreated());
        MvcResult login = mvc.perform(post("/api/auth/login").with(csrf()).contentType(JSON).content(credentials))
                .andExpect(status().isOk()).andReturn();
        return (MockHttpSession) login.getRequest().getSession(false);
    }

    private long createNote(MockHttpSession session, String title, String content) throws Exception {
        MvcResult created = mvc.perform(post("/api/notes").session(session).with(csrf()).contentType(JSON)
                        .content("{\"title\":\"" + title + "\",\"content\":\"" + content + "\"}"))
                .andExpect(status().isCreated()).andReturn();
        return ((Number) JsonPath.read(created.getResponse().getContentAsString(), "$.id")).longValue();
    }
}
