export const initialData = {
  users: [
    { id: 'alice', violationCount: 0, isFlagged: false },
    { id: 'bob', violationCount: 2, isFlagged: false },
    { id: 'carol', violationCount: 3, isFlagged: true },
  ],
  reviews: [],
};

export function createStore(seed = initialData) {
  const { users, reviews } = structuredClone(seed);
  return {
    users,
    reviews,
    findUser(id) { return users.find(user => user.id === id); },
    recordViolation(user) {
      user.violationCount += 1;
      if (user.violationCount >= 3) user.isFlagged = true;
    },
    createReview(data) {
      const review = { id: String(reviews.length + 1), ...data };
      reviews.push(review);
      return review;
    },
  };
}
