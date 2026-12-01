package com.printelyx.mobile

import android.os.SystemClock
import android.view.ViewGroup
import androidx.test.core.app.ActivityScenario
import androidx.test.espresso.Espresso.onView
import androidx.test.espresso.assertion.ViewAssertions.matches
import androidx.test.espresso.matcher.ViewMatchers.isDisplayed
import androidx.test.espresso.matcher.ViewMatchers.withId
import androidx.test.ext.junit.runners.AndroidJUnit4
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith

/**
 * Phase 14 final — emulator boot-smoke instrumentation (REAL emulator run).
 *
 * What these tests prove on a booted emulator (android-emulator-tests.yml):
 * 1. MainActivity launches, reaches the resumed state and stays alive — a
 *    startup crash (native or activity-level) fails here.
 * 2. The React Native surface mounts a real view hierarchy under the window
 *    content within the timeout. With metro reachable (the workflow starts it
 *    on the host and runs `adb reverse tcp:8081 tcp:8081`), the debug build
 *    loads the JS bundle and renders the first app screen; without metro the
 *    RN surface still mounts its connection UI — either way a frozen or
 *    crashed surface fails the timeout.
 *
 * What they deliberately do NOT claim: end-to-end SaaS flows (that requires
 * a reachable backend — see docs/phase-14/15-known-limitations.md).
 */
@RunWith(AndroidJUnit4::class)
class AppBootSmokeTest {

    @Test
    fun mainActivity_bootsWithoutCrashing() {
        ActivityScenario.launch(MainActivity::class.java).use { scenario ->
            scenario.onActivity { activity ->
                assertTrue(
                    "MainActivity should be created and not finishing/destroyed",
                    !activity.isFinishing && !activity.isDestroyed,
                )
            }
            onView(withId(android.R.id.content)).check(matches(isDisplayed()))
        }
    }

    @Test
    fun reactSurface_mountsViewHierarchyWithinTimeout() {
        ActivityScenario.launch(MainActivity::class.java).use {
            val deadline = SystemClock.elapsedRealtime() + MOUNT_TIMEOUT_MS
            var mounted = false
            while (SystemClock.elapsedRealtime() < deadline && !mounted) {
                try {
                    onView(withId(android.R.id.content)).check { view, _ ->
                        if (view is ViewGroup && view.childCount > 0) {
                            val reactRoot = view.getChildAt(0)
                            mounted =
                                reactRoot is ViewGroup &&
                                    reactRoot.childCount > 0
                        }
                    }
                } catch (_: Exception) {
                    // View not ready yet — poll again below.
                }
                if (!mounted) Thread.sleep(POLL_INTERVAL_MS)
            }
            assertTrue(
                "React Native surface did not mount a view hierarchy within " +
                                    (MOUNT_TIMEOUT_MS / 1000) + " s",
                mounted,
            )
        }
    }

    private companion object {
        const val MOUNT_TIMEOUT_MS = 120_000L
        const val POLL_INTERVAL_MS = 1_000L
    }
}
