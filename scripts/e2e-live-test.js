/**
 * Comprehensive Live Production E2E Verification
 * Tests signup, login, contact requests, acceptance, chatting, deletion, and health endpoints.
 */

const BACKEND_URL = "https://social-chat-backend-2.onrender.com/api";
const FRONTEND_URL = "https://social-chat-frontend.onrender.com";

function assert(condition, message) {
    if (!condition) {
        throw new Error("Assertion Failed: " + message);
    }
}

async function runTest() {
    console.log("==================================================");
    console.log("  STARTING FULL LIVE SOCIAL CHAT E2E VERIFICATION ");
    console.log("==================================================\n");

    const stamp = Date.now();
    const userA = {
        fullName: "Deep User A",
        email: `deep_a_${stamp}@socialchat.test`,
        password: "Password123!"
    };
    const userB = {
        fullName: "Deep User B",
        email: `deep_b_${stamp}@socialchat.test`,
        password: "Password123!"
    };

    // Step 1: Healthcheck
    console.log("1. Checking Live Backend Health (/ping)...");
    const pingRes = await fetch("https://social-chat-backend-2.onrender.com/ping");
    assert(pingRes.status === 200, `Ping failed with HTTP ${pingRes.status}`);
    const pingData = await pingRes.json();
    console.log("   [PASS] Backend alive: status=" + pingData.status + "\n");

    // Step 2: Frontend Check
    console.log("2. Checking Live Frontend Route (/follow-requests)...");
    const frontRes = await fetch(FRONTEND_URL + "/follow-requests");
    assert(frontRes.status === 200, `Frontend check failed with HTTP ${frontRes.status}`);
    console.log("   [PASS] Frontend served index.html with HTTP 200\n");

    // Step 3: Register User A
    console.log(`3. Registering User A (${userA.email})...`);
    let res = await fetch(`${BACKEND_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userA)
    });
    const dataA = await res.json();
    assert(res.status === 201 && dataA.token, "Signup User A failed: " + JSON.stringify(dataA));
    console.log(`   [PASS] User A created! ID: ${dataA._id}\n`);

    // Step 4: Register User B
    console.log(`4. Registering User B (${userB.email})...`);
    res = await fetch(`${BACKEND_URL}/auth/signup`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(userB)
    });
    const dataB = await res.json();
    assert(res.status === 201 && dataB.token, "Signup User B failed: " + JSON.stringify(dataB));
    console.log(`   [PASS] User B created! ID: ${dataB._id}\n`);

    // Step 5: User A discovers User B
    console.log("5. User A discovering available users (/follow/users)...");
    res = await fetch(`${BACKEND_URL}/follow/users`, {
        headers: { "Authorization": `Bearer ${dataA.token}` }
    });
    const usersList = await res.json();
    assert(Array.isArray(usersList), "Users list is not an array");
    const foundB = usersList.find(u => u._id === dataB._id);
    assert(foundB, "User B not found in User A's discover list");
    console.log(`   [PASS] User B found in discover list (${usersList.length} total users)\n`);

    // Step 6: User A sends Follow/Contact Request to User B
    console.log(`6. User A sending contact request to User B (${dataB._id})...`);
    res = await fetch(`${BACKEND_URL}/follow/request/${dataB._id}`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${dataA.token}` }
    });
    const reqResult = await res.json();
    assert(res.status === 200, "Send request failed: " + JSON.stringify(reqResult));
    console.log(`   [PASS] Request sent! Result: ${reqResult.message}\n`);

    // Step 7: User B checks incoming contact requests
    console.log("7. User B checking incoming requests (/follow/requests)...");
    res = await fetch(`${BACKEND_URL}/follow/requests`, {
        headers: { "Authorization": `Bearer ${dataB.token}` }
    });
    const incomingReqs = await res.json();
    assert(Array.isArray(incomingReqs), "Incoming requests is not an array");
    const reqFromA = incomingReqs.find(u => u._id === dataA._id);
    assert(reqFromA, "User A's request not found in User B's incoming list");
    console.log(`   [PASS] User B successfully received request from: ${reqFromA.fullName} (${reqFromA.email})\n`);

    // Step 8: User B accepts contact request
    console.log(`8. User B accepting contact request from User A (${dataA._id})...`);
    res = await fetch(`${BACKEND_URL}/follow/accept/${dataA._id}`, {
        method: "POST",
        headers: { "Authorization": `Bearer ${dataB.token}` }
    });
    const acceptResult = await res.json();
    assert(res.status === 200, "Accept request failed: " + JSON.stringify(acceptResult));
    console.log(`   [PASS] Request accepted! Result: ${acceptResult.message}\n`);

    // Step 9: Verify both users are now in contacts list
    console.log("9. Verifying mutual contact status (/messages/contacts)...");
    res = await fetch(`${BACKEND_URL}/messages/contacts`, {
        headers: { "Authorization": `Bearer ${dataA.token}` }
    });
    const contactsA = await res.json();
    assert(contactsA.some(c => c._id === dataB._id), "User B not in User A's contacts");

    res = await fetch(`${BACKEND_URL}/messages/contacts`, {
        headers: { "Authorization": `Bearer ${dataB.token}` }
    });
    const contactsB = await res.json();
    assert(contactsB.some(c => c._id === dataA._id), "User A not in User B's contacts");
    console.log("   [PASS] Mutual friendship/contact confirmed on both sides!\n");

    // Step 10: User A sends Message to User B
    console.log("10. User A sending message to User B...");
    const msgText = "Hey Deep B! Live test message at " + new Date().toLocaleTimeString();
    res = await fetch(`${BACKEND_URL}/messages/send/${dataB._id}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${dataA.token}`
        },
        body: JSON.stringify({ text: msgText })
    });
    const sentMsg = await res.json();
    assert(res.status === 201 && sentMsg._id, "Message send failed: " + JSON.stringify(sentMsg));
    console.log(`   [PASS] Message sent! ID: ${sentMsg._id}, Text: "${sentMsg.text}"\n`);

    // Step 11: User B reads message from User A
    console.log("11. User B reading messages from User A...");
    res = await fetch(`${BACKEND_URL}/messages/${dataA._id}`, {
        headers: { "Authorization": `Bearer ${dataB.token}` }
    });
    const bMessages = await res.json();
    assert(Array.isArray(bMessages) && bMessages.some(m => m._id === sentMsg._id), "Sent message not found in User B chat");
    console.log(`   [PASS] User B received message: "${bMessages[bMessages.length - 1].text}"\n`);

    // Step 12: User B replies to User A
    console.log("12. User B replying to User A...");
    const replyText = "Hello Deep A! Got your message clearly.";
    res = await fetch(`${BACKEND_URL}/messages/send/${dataA._id}`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${dataB.token}`
        },
        body: JSON.stringify({ text: replyText })
    });
    const sentReply = await res.json();
    assert(res.status === 201 && sentReply._id, "Reply send failed: " + JSON.stringify(sentReply));
    console.log(`   [PASS] Reply sent! ID: ${sentReply._id}, Text: "${sentReply.text}"\n`);

    // Step 13: User A deletes their message
    console.log("13. User A deleting their original message...");
    res = await fetch(`${BACKEND_URL}/messages/${sentMsg._id}`, {
        method: "DELETE",
        headers: { "Authorization": `Bearer ${dataA.token}` }
    });
    const deleteResult = await res.json();
    assert(res.status === 200, "Delete message failed: " + JSON.stringify(deleteResult));
    console.log(`   [PASS] Message deleted! Message: ${deleteResult.message}\n`);

    console.log("==================================================");
    console.log("  ALL 13 LIVE PRODUCTION TESTS PASSED WITH 100%!   ");
    console.log("==================================================");
}

runTest().catch(err => {
    console.error("\n❌ E2E LIVE TEST FAILED:", err.message);
    process.exit(1);
});
