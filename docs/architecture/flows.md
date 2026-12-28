# Flows

The three requests that matter most, step by step.

## Adding food with no signal

```mermaid
sequenceDiagram
    actor Cook
    participant Screen as Phone app
    participant Queue as Offline queue
    participant API
    participant DB as Database
    Cook->>Screen: Adds spinach
    Screen->>Queue: addFood, with an id made on the phone
    Queue-->>Screen: Kitchen with spinach in it, right away
    Queue--xAPI: No signal, so the change waits
    Note over Queue: Saved on the phone, tried again every 15 seconds
    Queue->>API: POST /kitchen/foods
    API->>DB: Lock the kitchen, insert unless the id exists, rebuild the list
    DB-->>API: The whole kitchen
    API-->>Queue: The whole kitchen
    Queue-->>Screen: The server's version replaces the guess
```

If the answer is lost on the way back, the same request goes again. The id already exists, so nothing is added twice. See the [offline queue](offline-queue.md).

## Filling the week

```mermaid
sequenceDiagram
    participant Screen as Phone app
    participant Door as Front door
    participant API
    participant Kitchens
    participant Rules
    participant DB as Database
    Screen->>Door: POST /kitchen/plan/fill
    Door->>API: Not a flood, passed on
    API->>DB: Which kitchen does this cookie open? Is it over its count?
    API->>Kitchens: fillWeek
    Kitchens->>DB: Lock the kitchen and read all of it
    Kitchens->>Rules: fillPlan
    Note over Rules: Night by night. Food used on Monday is gone by Tuesday
    Rules-->>Kitchens: Dinners for the empty nights
    Kitchens->>DB: Save them and rebuild the shopping list
    API-->>Screen: The whole kitchen
```

Nights the cook already chose are left alone. See the [rules](rules.md) and [kitchens](kitchens.md).

## An assistant asking what's for dinner

```mermaid
sequenceDiagram
    participant Assistant as AI assistant
    participant MCP as MCP server
    participant DB as Database
    participant Rules
    Assistant->>MCP: List tools, with a kitchen's API key
    MCP->>DB: Which kitchen does this key open?
    MCP-->>Assistant: 14 tools
    Assistant->>MCP: tonight
    MCP->>DB: Read the kitchen
    MCP->>Rules: Rank the dinners
    MCP-->>Assistant: The dinner, why it came up, and what to buy
```

The assistant brings its own model, and whoever uses it pays for it. Rusk answers with rules. See the [MCP server](mcp-server.md).
