package com.techstore.channels.webbff;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/** Navegador mínimo: guarda cookies por servidor y no sigue redirecciones. La web (puerto 4200) es el servidor probado. */
public class TestBrowser {

    static final String WEB = "http://localhost:4200";

    private final HttpClient client = HttpClient.newHttpClient();
    private final Map<String, Map<String, String>> cookies = new HashMap<>();
    private final String server;

    /** Todo lo que el servidor del ERP envió al navegador. */
    final List<String> received = new ArrayList<>();

    public TestBrowser(int port) {
        server = "http://localhost:" + port;
    }

    public HttpResponse<String> get(String url) throws IOException, InterruptedException {
        return send(url, null);
    }

    public HttpResponse<String> post(String url, Map<String, String> form) throws IOException, InterruptedException {
        return send(url, form);
    }

    String cookie(String name) {
        return jar(server).get(name);
    }

    void setCookie(String name, String value) {
        jar(server).put(name, value);
    }

    private HttpResponse<String> send(String url, Map<String, String> form) throws IOException, InterruptedException {
        String real = url.startsWith("/") ? server + url : url;
        if (real.startsWith(WEB)) {
            real = server + real.substring(WEB.length());
        }
        String origin = "http://localhost:" + URI.create(real).getPort();
        HttpRequest.Builder request = HttpRequest.newBuilder(URI.create(real)).timeout(Duration.ofSeconds(20));
        if (!jar(origin).isEmpty()) {
            request.header(
                    "Cookie",
                    jar(origin).entrySet().stream()
                            .map(c -> c.getKey() + "=" + c.getValue())
                            .collect(Collectors.joining("; ")));
        }
        if (form != null) {
            request.header("Content-Type", "application/x-www-form-urlencoded")
                    .POST(HttpRequest.BodyPublishers.ofString(form.entrySet().stream()
                            .map(f -> f.getKey() + "=" + URLEncoder.encode(f.getValue(), StandardCharsets.UTF_8))
                            .collect(Collectors.joining("&"))));
        }
        HttpResponse<String> response = client.send(request.build(), HttpResponse.BodyHandlers.ofString());
        response.headers().allValues("set-cookie").forEach(header -> {
            String[] cookie = header.split(";", 2)[0].split("=", 2);
            if (header.contains("Max-Age=0")) {
                jar(origin).remove(cookie[0]);
            } else {
                jar(origin).put(cookie[0], cookie[1]);
            }
        });
        if (origin.equals(server)) {
            received.add(response.headers().map() + response.body());
        }
        return response;
    }

    private Map<String, String> jar(String origin) {
        return cookies.computeIfAbsent(origin, key -> new LinkedHashMap<>());
    }
}
