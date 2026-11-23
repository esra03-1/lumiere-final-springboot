package com.lumiere.salon;

import org.junit.jupiter.api.Test;
import org.springframework.boot.availability.*;
import org.springframework.mock.web.*;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

class StartupReadinessTest {
    @Test void earlyRequestsWaitForInitialAccountsInsteadOfAcquiringDatabaseLocks() throws Exception {
        ApplicationAvailability availability=mock(ApplicationAvailability.class);
        when(availability.getReadinessState()).thenReturn(ReadinessState.REFUSING_TRAFFIC);
        var filter=new StartupReadinessFilter(availability);
        var request=new MockHttpServletRequest("GET","/login"); var response=new MockHttpServletResponse();
        var chain=new MockFilterChain(); filter.doFilter(request,response,chain);
        assertEquals(503,response.getStatus()); assertEquals("2",response.getHeader("Retry-After")); assertNull(chain.getRequest());
        assertTrue(response.getContentAsString().contains("http-equiv=\"refresh\""));
        var apiResponse=new MockHttpServletResponse(); filter.doFilter(new MockHttpServletRequest("GET","/api/state"),apiResponse,new MockFilterChain());
        assertEquals(503,apiResponse.getStatus()); assertTrue(apiResponse.getContentType().startsWith("application/json"));
        when(availability.getReadinessState()).thenReturn(ReadinessState.ACCEPTING_TRAFFIC);
        var readyChain=new MockFilterChain(); filter.doFilter(new MockHttpServletRequest("GET","/login"),new MockHttpServletResponse(),readyChain);
        assertNotNull(readyChain.getRequest());
    }
}
