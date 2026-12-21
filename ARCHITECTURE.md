# Architecture
```mermaid
flowchart LR
  React <-->|REST + WebSocket| Node
  Node --> MongoDB
  Node --> Groq
```

## Data model
- balls: seq, innings, over, ball, runs, wicket, batter
- users: name, email, password hash, role
- predictions: userId, over, bucket, points
- chat: name, text, time

## Trade-offs
One server keeps balls in memory. It is fast, but running more servers would need Redis pub/sub.