# Database design

```mermaid
erDiagram
    MEMBER_ROLE ||..o{ MEMBER : assigns
    MEMBER |o..o{ SALE_ORDER : places
    SALE_ORDER ||..o{ SALE_ORDER_ITEM : contains
    PRODUCT ||..o{ SALE_ORDER_ITEM : listed_in
    MEMBER ||..o{ REVIEW : writes
    PRODUCT ||..o{ REVIEW : receives
    REVIEW ||..o{ COMMENT : contains
    MEMBER ||..o{ COMMENT : writes
    COMMENT |o..o{ COMMENT : parent_of

    MEMBER_ROLE["member_role"] {
        integer id PK
        varchar name
    }

    MEMBER["member"] {
        integer id PK
        varchar username UK
        varchar email UK
        date dob
        varchar password
        integer role FK
        char gender
    }

    PRODUCT["product"] {
        integer id PK
        varchar name
        text description
        numeric unit_price
        numeric stock_quantity
        varchar country
        varchar product_type
        varchar image_url
        timestamp manufactured_on
    }

    SALE_ORDER["sale_order"] {
        integer id PK
        integer member_id FK
        timestamp order_datetime
        varchar status
    }

    SALE_ORDER_ITEM["sale_order_item"] {
        integer id PK
        integer sale_order_id FK
        integer product_id FK
        numeric quantity
    }

    REVIEW["review"] {
        integer id PK
        integer member_id FK
        integer product_id FK
        smallint rating
        text review_text
        timestamptz created_at
        timestamptz updated_at
    }

    COMMENT["comment"] {
        integer id PK
        integer review_id FK
        integer member_id FK
        integer parent_comment_id FK
        text comment_text
        timestamptz created_at
    }
```

## Review and comment design

- A review belongs to one member and one product. The review has its own ID, so a comment can refer to a specific review even when a product has several. The schema allows multiple reviews for the same member and product.
- A rating is a whole number from 1 to 5. Review and comment text must contain at least one non-whitespace character. The review starts with matching creation and update timestamps. The review update function will set the update timestamp when it edits a row.
- A top-level comment has a null `parent_comment_id`. A reply references its parent through `(review_id, parent_comment_id)`, which must match the parent row’s `(review_id, id)`. This keeps the reply under the same review as its parent.
- For example, if comment 12 under review 7 asks whether a bottle fits a cup holder, the reply records review 7 and parent comment 12. A reply under review 8 cannot use comment 12 as its parent.
- Deleting a review cascades to its entire discussion. The current parent foreign key prevents direct deletion of a comment while it has replies.
- The starter order’s `member_id` is nullable, so the diagram allows an order to have zero or one member. The completed-purchase rule looks up the review author and product through `sale_order` and `sale_order_item`. The planned `create_review` function will enforce that rule before inserting.
