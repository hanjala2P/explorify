import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

const fetchReviews = async () => {
  const { data } = await axios.get('/data/reviews.json');
  return data;
};

export const useReviews = () => {
  return useQuery({
    queryKey: ['reviews'],
    queryFn: fetchReviews,
  });
};
