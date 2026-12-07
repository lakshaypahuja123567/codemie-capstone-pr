package com.simnote;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;

class EmptyStateJsTest {

    @Test
    void noMatchSearchRendersEmptyStateWithoutConsoleErrors() throws Exception {
        NodeScripts.Result result = NodeScripts.run("empty-state.test.js",
                NodeScripts.classpath("static").toString());

        assertThat(result.exitCode()).as(result.output()).isZero();
        assertThat(result.output()).contains("empty-state tests passed");
    }
}
