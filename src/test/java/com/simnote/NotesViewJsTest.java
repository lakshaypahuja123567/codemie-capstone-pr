package com.simnote;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class NotesViewJsTest {

    @Test
    void sortAndFilterPureFunctionsBehaveAsDocumented() throws Exception {
        NodeScripts.Result result = NodeScripts.run("notes-view.test.js",
                NodeScripts.classpath("static/notes-view.js").toString());

        assertThat(result.exitCode()).as(result.output()).isZero();
        assertThat(result.output()).contains("notes-view tests passed");
    }
}
