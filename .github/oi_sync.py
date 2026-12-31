import base64
import json
import re
import sys

from guestbook_sync import github, pages, public_note, visible


API = "repos/hzwer/hzwer.github.io/contents/oi/live-comments.json"
TERM = re.compile(r"hzwer OI / ([a-z0-9-]{1,80})(?: / ((?:comment|github)-[0-9]+))?")
QUERY = """query($cursor:String){
  repository(owner:"hzwer",name:"hzwer.github.io"){
    discussions(first:50,after:$cursor,orderBy:{field:UPDATED_AT,direction:DESC}){
      pageInfo{hasNextPage endCursor}
      nodes{id number title category{slug} comments{totalCount}}
    }
  }
}"""


def discussions():
    cursor = None
    while True:
        data = github("graphql", "POST", query=QUERY, variables={"cursor": cursor})
        if data.get("errors"):
            raise RuntimeError("Incomplete discussion list")
        result = data["data"]["repository"]["discussions"]
        yield from result["nodes"]
        if not result["pageInfo"]["hasNextPage"]:
            break
        cursor = result["pageInfo"]["endCursor"]


def snapshot():
    threads = {}
    for discussion in discussions():
        match = TERM.fullmatch(discussion["title"])
        if not match or discussion["category"]["slug"] != "announcements" or not discussion["comments"]["totalCount"]:
            continue
        slug, parent = match.groups()
        for note in pages(discussion["id"], "comments", "Discussion"):
            if not visible(note):
                continue
            item = public_note(note)
            item.update(parent=parent, discussion=discussion["number"])
            threads.setdefault(slug, []).append(item)
            if note["replies"]["totalCount"]:
                for reply in pages(note["id"], "replies", "DiscussionComment"):
                    if visible(reply):
                        child = public_note(reply)
                        child.update(parent=f'github-{item["id"]}', discussion=discussion["number"])
                        threads[slug].append(child)
    for notes in threads.values():
        notes.sort(key=lambda row: (row["date"], row["id"]))
    return threads


if __name__ == "__main__":
    data = snapshot()
    print("Articles:",len(data),"public comments:",sum(map(len,data.values())))
    if sys.argv[1:] == ["--publish"]:
        previous = github(API, "GET")
        if json.loads(base64.b64decode(previous["content"])) != data:
            payload = json.dumps(data, ensure_ascii=False, sort_keys=True).encode()
            github(API, "PUT", branch="main", sha=previous["sha"],
                   message="Sync public OI discussions", content=base64.b64encode(payload).decode())
